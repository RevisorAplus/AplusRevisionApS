import { afterEach, describe, expect, it, vi } from 'vitest';
import { buildDetails, buildLeadData } from './signupPayload';
import { initialState } from '../signup/reducer';
import { newCompany, type SignupState } from '../signup/types';

const insert = vi.fn(async () => ({ error: null }));
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ from: () => ({ insert }) }) }));

const state = (): SignupState => ({
  ...initialState(new URLSearchParams()),
  nextId: 3,
  companies: [
    newCompany(1, { name: 'Fjordlys Demo ApS', cvr: '91827364', form: 'ApS', address: 'Fjordvej 1', zip: '2100', city: 'København Ø', tier: '60', employees: '3', program: 'Dinero' }),
    newCompany(2, { name: 'Fjordlys Holding ApS', cvr: '91827365', form: 'ApS', address: 'Fjordvej 1', zip: '2100', city: 'København Ø', service: 'aarsregnskab', type: 'holding', fiscal: '2025', existing: 'Nej' }),
  ],
  contact: { name: 'Mette Fjord', phone: '+45 50 29 51 59', email: 'mette@fjordlys.example' },
  accepted: true,
});
const now = new Date('2026-12-15T10:00:00.000Z');
const meeting = { wish: '2026-12-16 10:00', wishText: 'onsdag 16-12-2026 kl. 10:00' };

afterEach(() => {
  vi.unstubAllEnvs();
  insert.mockClear();
});

describe('buildLeadData', () => {
  it('has the agreed shape', () => {
    expect(buildLeadData(state(), { now, test: false, prefill: 'komplet:60', meeting })).toMatchInlineSnapshot(`
      {
        "companies": [
          {
            "address": "Fjordvej 1",
            "city": "København Ø",
            "cvr": "91827364",
            "economicAddon": false,
            "employees": 3,
            "form": "ApS",
            "monthlyExVat": 1495,
            "name": "Fjordlys Demo ApS",
            "program": "Dinero",
            "service": "komplet",
            "tier": 60,
            "zip": "2100",
          },
          {
            "address": "Fjordvej 1",
            "city": "København Ø",
            "cvr": "91827365",
            "existingCustomer": false,
            "fiscalYear": "2025",
            "form": "ApS",
            "name": "Fjordlys Holding ApS",
            "oneTimeExVat": 1995,
            "service": "aarsregnskab",
            "type": "holding",
            "zip": "2100",
          },
        ],
        "contact": {
          "email": "mette@fjordlys.example",
          "name": "Mette Fjord",
          "phone": "+45 50 29 51 59",
        },
        "flags": {
          "honeypot": false,
          "tooFast": false,
        },
        "kind": "signup",
        "meeting": {
          "wish": "2026-12-16 10:00",
          "wishText": "onsdag 16-12-2026 kl. 10:00",
        },
        "source": {
          "page": "/tilmelding",
          "prefill": "komplet:60",
        },
        "terms": {
          "accepted": true,
          "acceptedAt": "2026-12-15T10:00:00.000Z",
          "annualBinding6Months": true,
        },
        "test": false,
        "totals": {
          "monthlyExVat": 1495,
          "monthlyInclVat": 1868.75,
          "oneTimeExVat": 1995,
          "oneTimeInclVat": 2493.75,
        },
        "version": 1,
      }
    `);
  });
  it('has no undefined fields and no old labels', () => {
    const d = buildLeadData(state(), { now, test: false, prefill: 'komplet:60', meeting });
    const json = JSON.stringify(d);
    expect(JSON.parse(json)).toEqual(JSON.parse(JSON.stringify(d)));
    const walk = (v: unknown): void => {
      if (v && typeof v === 'object') Object.values(v).forEach((x) => { expect(x).not.toBeUndefined(); walk(x); });
    };
    walk(d);
    expect(json + buildDetails(d).join()).not.toMatch(/Fuld pakke|Kun årsregnskab|"fuld"/);
  });
  it('omits meeting without komplet and marks test only in test mode', () => {
    const s = { ...state(), companies: [state().companies[1]] };
    const d = buildLeadData(s, { now, test: true, prefill: 'aarsregnskab:holding', meeting });
    expect(d.meeting).toBeUndefined();
    expect(d.test).toBe(true);
    expect(buildLeadData(state(), { now, test: false, prefill: 'x' }).test).toBe(false);
  });
});

describe('submitLead', () => {
  const lead = () => ({
    source: 'signup' as const, name: 'Mette Fjord', email: 'mette@fjordlys.example', phone: '+45 50 29 51 59',
    company: 'Fjordlys Demo ApS + Fjordlys Holding ApS',
    details: buildDetails(buildLeadData(state(), { now, test: false, prefill: 'komplet:60', meeting })),
    leadData: buildLeadData(state(), { now, test: false, prefill: 'komplet:60', meeting }),
  });
  const load = async () => (await import('./submit')).submitLead;

  it('inserts lead_data, source signup and a readable message', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:1');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-key');
    await (await load())(lead());
    expect(insert).toHaveBeenCalledTimes(1);
    const row = (insert.mock.calls[0] as unknown as [Record<string, unknown>])[0];
    expect(row).toMatchObject({ source: 'signup', status: 'new', company: 'Fjordlys Demo ApS + Fjordlys Holding ApS', email: 'mette@fjordlys.example' });
    expect(typeof row.lead_data).toBe('object');
    expect(row.message).toContain('Fjordlys Holding ApS');
  });
  it('uses status test in test mode', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:1');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-key');
    vi.stubEnv('VITE_LEAD_TEST_MODE', '1');
    await (await load())(lead());
    expect((insert.mock.calls[0] as unknown as [Record<string, unknown>])[0].status).toBe('test');
  });
  it('does nothing when the honeypot is filled', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:1');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-key');
    await (await load())({ ...lead(), trap: 'bot' });
    expect(insert).not.toHaveBeenCalled();
  });
  it('is a no-op without marketing consent and does not fail the lead if ads throw', async () => {
    vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:1');
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-key');
    const report = vi.fn();
    delete window.gtag_report_conversion;
    await (await load())(lead());
    expect(report).not.toHaveBeenCalled();
    window.gtag_report_conversion = report;
    await (await load())(lead());
    expect(report).toHaveBeenCalledTimes(1);
    window.gtag_report_conversion = () => {
      throw new Error('ads blocked');
    };
    await expect((await load())(lead())).resolves.toBeUndefined();
  });
  it('dry run makes no network call', async () => {
    vi.stubEnv('VITE_LEAD_DRY_RUN', '1');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    await (await load())(lead());
    expect(insert).not.toHaveBeenCalled();
    expect(info).toHaveBeenCalled();
  });
});
