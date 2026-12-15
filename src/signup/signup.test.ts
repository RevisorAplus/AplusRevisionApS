import { describe, expect, it } from 'vitest';
import { initialState, reducer } from './reducer';
import { newCompany, type SignupState } from './types';
import { stepsFor, validateStep } from './validation';

const base = () => initialState(new URLSearchParams());
const filled = (s: SignupState): SignupState => ({
  ...s,
  companies: s.companies.map((c, i) => ({ ...c, name: `Fjordlys ${i}`, cvr: `9182736${i}`, address: 'Fjordvej 1', zip: '2100', city: 'København Ø', employees: '2', fiscal: '2025', existing: 'Nej' as const, program: 'Dinero' })),
  contact: { name: 'Mette Fjord', phone: '+45 50 29 51 59', email: 'mette@fjordlys.example' },
});

describe('reducer', () => {
  it('adds and removes companies within 1..5, each keeping its own service and size', () => {
    let s = base();
    s = reducer(s, { type: 'company', id: 1, patch: { tier: '400' } });
    s = reducer(s, { type: 'add' });
    s = reducer(s, { type: 'company', id: 2, patch: { service: 'aarsregnskab', type: 'holding' } });
    expect(s.companies.map((c) => [c.service, c.tier, c.type])).toEqual([['komplet', '400', 'aps'], ['aarsregnskab', '60', 'holding']]);
    for (let i = 0; i < 10; i++) s = reducer(s, { type: 'add' });
    expect(s.companies).toHaveLength(5);
    expect(new Set(s.companies.map((c) => c.id)).size).toBe(5);
    for (let i = 0; i < 10; i++) s = reducer(s, { type: 'remove', id: s.companies[s.companies.length - 1].id });
    expect(s.companies).toHaveLength(1);
    expect(reducer(s, { type: 'remove', id: 1 }).companies).toHaveLength(1);
  });
});

describe('url prefill', () => {
  const first = (q: string) => initialState(new URLSearchParams(q)).companies[0];
  it('reads ydelse, bilag and type', () => {
    expect(first('ydelse=komplet&bilag=60')).toMatchObject({ service: 'komplet', tier: '60' });
    expect(first('ydelse=aarsregnskab&type=aps')).toMatchObject({ service: 'aarsregnskab', type: 'aps' });
    expect(first('bilag=100')).toMatchObject({ service: 'komplet', tier: '100' });
  });
  it('ignores invalid values silently', () => {
    expect(first('ydelse=xyz&bilag=7')).toMatchObject({ service: 'komplet', tier: '60' });
    expect(first('ydelse=aarsregnskab&type=<script>')).toMatchObject({ service: 'aarsregnskab', type: 'aps' });
  });
});

describe('validation and navigation', () => {
  it('rejects duplicate CVR numbers', () => {
    let s = filled(base());
    s = reducer(s, { type: 'add' });
    s = filled(s);
    s = { ...s, companies: s.companies.map((c) => ({ ...c, cvr: '91827364' })) };
    expect(validateStep('virksomheder', s)['co-1-cvr']).toBe('CVR-nummeret er allerede tilføjet');
  });
  it('requires name, cvr and address with Danish messages', () => {
    const e = validateStep('virksomheder', base());
    expect(e['co-0-cvr']).toMatch(/CVR/);
    expect(e['co-0-address']).toBe('Skriv virksomhedens adresse.');
    expect(validateStep('ydelser', base())['co-0-name']).toBe('Skriv virksomhedens navn.');
  });
  it('asks for regnskabsår only for årsregnskab and employees only for komplet', () => {
    const k = validateStep('virksomheder', base());
    expect(k['co-0-employees']).toBeDefined();
    expect(k['co-0-fiscal']).toBeUndefined();
    const a = validateStep('virksomheder', { ...base(), companies: [newCompany(1, { service: 'aarsregnskab' })] });
    expect(a['co-0-fiscal']).toBeDefined();
    expect(a['co-0-existing']).toBeDefined();
    expect(a['co-0-employees']).toBeUndefined();
  });
  it('skips program and meeting steps without komplet', () => {
    expect(stepsFor(base())).toEqual(['ydelser', 'virksomheder', 'program', 'vilkaar', 'moede', 'velkommen']);
    expect(stepsFor({ companies: [newCompany(1, { service: 'aarsregnskab' })] })).toEqual(['ydelser', 'virksomheder', 'vilkaar', 'velkommen']);
  });
  it('blocks over 1.000 bilag in step 1', () => {
    const s = { ...base(), companies: [newCompany(1, { name: 'X', tier: 'over' })] };
    expect(validateStep('ydelser', s)['co-0-tier']).toMatch(/Over 1\.000 bilag/);
  });
});
