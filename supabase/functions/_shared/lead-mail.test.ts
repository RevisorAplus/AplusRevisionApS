// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { ANNUAL_ONLY, ECONOMIC_ADDON_PRICE, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, TIERS } from '../../../src/lib/pricing';
import { PRICE_TABLE, buildCustomerMail, buildInternalMail, isReservedAddress, oneLine, type LeadData, type LeadRow } from './lead-mail.ts';
import { handleNotify, type NotifyEnv } from './notify-handler.ts';
import { handleList } from './list-handler.ts';

const ID = '11111111-2222-3333-4444-555555555555';
const NOW = new Date('2026-12-15T10:00:00.000Z');

const leadData = (over: Partial<LeadData> = {}): LeadData => ({
  version: 1, kind: 'signup', test: false,
  contact: { name: 'Mette Fjord', email: 'mette@fjordlys.example', phone: '+45 50 29 51 59' },
  companies: [
    { name: 'Fjordlys Demo ApS', cvr: '91827364', service: 'komplet', tier: 60, employees: 3, program: 'Dinero', economicAddon: false, monthlyExVat: 1495, address: 'Fjordvej 1', zip: '2100', city: 'København Ø' },
    { name: 'Fjordlys Holding ApS', cvr: '91827365', service: 'aarsregnskab', type: 'holding', fiscalYear: '2025', existingCustomer: false, oneTimeExVat: 1995, address: 'Fjordvej 1', zip: '2100', city: 'København Ø' },
  ],
  totals: { monthlyExVat: 1495, oneTimeExVat: 1995, monthlyInclVat: 1868.75, oneTimeInclVat: 2493.75 },
  terms: { accepted: true, acceptedAt: NOW.toISOString(), annualBinding6Months: true },
  meeting: { wish: '2026-12-16 10:00', wishText: 'onsdag 16-12-2026 kl. 10:00' },
  source: { page: '/tilmelding', prefill: 'komplet:60' },
  ...over,
});
const row = (over: Partial<LeadRow> = {}): LeadRow => ({
  id: ID, name: 'Mette Fjord', email: 'mette@fjordlys.example', phone: '+45 50 29 51 59', company: 'Fjordlys Demo ApS + Fjordlys Holding ApS',
  message: '', source: 'signup', language: 'da', created_at: new Date(NOW.getTime() - 30_000).toISOString(), status: 'new',
  lead_data: leadData(), confirmation_sent_at: null, ...over,
});
const realEmail = { email: 'kunde@firma.dk', lead_data: leadData({ contact: { name: 'Mette Fjord', email: 'kunde@firma.dk', phone: '1' } }) };

describe('price table copy', () => {
  it('matches src/lib/pricing.ts', () => {
    expect(PRICE_TABLE.tiers).toEqual(TIERS.map((t) => [t.max, t.price]));
    expect(PRICE_TABLE.annual).toEqual({ enkeltmand: ANNUAL_ONLY.enkeltmand.price, aps: ANNUAL_ONLY.aps.price, holding: ANNUAL_ONLY.holding.price });
    expect([PRICE_TABLE.includedEmployees, PRICE_TABLE.extraEmployee, PRICE_TABLE.economicAddon]).toEqual([INCLUDED_EMPLOYEES, EXTRA_EMPLOYEE_PRICE, ECONOMIC_ADDON_PRICE]);
  });
});

describe('mail text', () => {
  it('internal mail lists both companies, totals and dd-mm-åååå', () => {
    const m = buildInternalMail(row(), { test: false });
    expect(m.subject).toBe('Ny tilmelding: Fjordlys Demo ApS + Fjordlys Holding ApS (Komplet regnskabspakke, op til 60 bilag, Årsregnskab, Holding)');
    for (const t of [m.text, m.html]) {
      expect(t).toContain('Fjordlys Holding ApS');
      expect(t).toContain('91827365');
    }
    expect(m.text.replace(/\u00a0/g, ' ')).toContain('1.495,00 kr.');
    expect(m.text).toContain('16-12-2026');
    expect(m.text).not.toContain('Pris afviger');
  });
  it('flags a price that deviates from the list', () => {
    const d = leadData();
    d.companies[0].monthlyExVat = 1000;
    expect(buildInternalMail(row({ lead_data: d }), { test: false }).text).toContain('Pris afviger fra prislisten');
  });
  it('prefixes test mails and escapes html, stripping CR/LF', () => {
    const evil = '<img src=x onerror=alert(1)>\r\nBcc: x@y.dk';
    const d = leadData();
    d.companies[0].name = evil;
    const m = buildInternalMail(row({ lead_data: d }), { test: true });
    expect(m.subject.startsWith('[TEST] ')).toBe(true);
    expect(m.subject).not.toMatch(/[\r\n]/);
    expect(m.html).not.toContain('<img');
    expect(m.html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(oneLine('a\r\nb')).toBe('a b');
  });
  it('customer mail is Danish and lists both companies', () => {
    const m = buildCustomerMail(row());
    expect(m.subject).toBe('Vi har modtaget din tilmelding');
    expect(m.text).toContain('Hej Mette,');
    expect(m.text).toContain('Fjordlys Demo ApS');
    expect(m.text).toContain('Fjordlys Holding ApS');
    expect(m.text).toContain('Du får en separat mail med link til din kundeside.');
    expect(m.text).toContain('Ønsket tid til opstartsmøde: onsdag 16-12-2026 kl. 10:00');
    expect(m.text).not.toMatch(/Opret|Fuld pakke/);
  });
  it('a pure årsregnskab mail has no meeting', () => {
    const d = leadData();
    d.companies = [d.companies[1]];
    delete d.meeting;
    const m = buildCustomerMail(row({ lead_data: d }));
    expect(m.text).not.toContain('Ønsket tid');
    expect(m.text).toContain('Vi udarbejder årsregnskabet, når vi har modtaget materialet');
    expect(m.text).toContain('6 måneders binding');
  });
  it('recognises reserved addresses', () => {
    for (const a of ['a@example.com', 'a@x.example.org', 'a@fjordlys.example', 'a@x.test', 'a@x.invalid', 'a@x.localhost']) expect(isReservedAddress(a)).toBe(true);
    expect(isReservedAddress('a@firma.dk')).toBe(false);
  });
});

function setup(r: LeadRow | null, opts: { recent?: number; resend?: number; sent?: Array<{ confirmation_sent_at: string }> } = {}) {
  const calls: Array<{ url: string; init?: RequestInit }> = [];
  const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
    const u = String(url);
    calls.push({ url: u, init });
    if (u.includes('api.resend.com')) return new Response('{}', { status: opts.resend ?? 200 });
    if (u.includes('id=eq.') && (init?.method ?? 'GET') === 'GET') return new Response(JSON.stringify(r ? [r] : []));
    if (u.includes('confirmation_sent_at=gte')) return new Response(JSON.stringify(opts.sent ?? []));
    if (u.includes('email=eq.')) return new Response(JSON.stringify(Array.from({ length: opts.recent ?? 1 }, (_, i) => ({ id: String(i) }))));
    return new Response('{}');
  }) as unknown as typeof fetch;
  const resend = () => calls.filter((c) => c.url.includes('resend')).map((c) => JSON.parse(String(c.init?.body)));
  return { f, calls, resend };
}
const env: NotifyEnv = { RESEND_API_KEY: 'test-resend', SUPABASE_URL: 'https://db.example', SUPABASE_SERVICE_ROLE_KEY: 'test-service', LEAD_MAIL_FROM: undefined };
const req = (body: unknown) => new Request('https://f.example/notify', { method: 'POST', body: JSON.stringify(body) });

describe('notify-new-lead handler', () => {
  it('sends the internal mail from the own domain and the customer confirmation to the row email', async () => {
    const r = row(realEmail);
    const { f, resend, calls } = setup(r);
    const res = await handleNotify(req({ id: ID, email: 'attacker@evil.dk' }), env, f, NOW);
    expect(res.status).toBe(200);
    const [internal, customer] = resend();
    expect(internal.from).toMatch(/@aplusrevision\.dk>$/);
    expect(internal.from).not.toContain('resend.dev');
    expect(internal.to).toEqual(['revisor@aplusrevision.dk']);
    expect(internal.reply_to).toBe('kunde@firma.dk');
    expect(customer.to).toEqual(['kunde@firma.dk']);
    expect(customer.reply_to).toBe('revisor@aplusrevision.dk');
    expect(customer.subject).toBe('Vi har modtaget din tilmelding');
    expect(customer.text).toContain('Fjordlys Holding ApS');
    expect(calls.some((c) => c.init?.method === 'PATCH' && String(c.init.body).includes('confirmation_sent_at'))).toBe(true);
  });
  it.each([
    ['test flag', { lead_data: leadData({ test: true }), email: 'kunde@firma.dk' }, {}, env],
    ['test status', { status: 'test', email: 'kunde@firma.dk' }, {}, env],
    ['reserved address', {}, {}, env],
    ['contact_form', { source: 'contact_form', email: 'kunde@firma.dk' }, {}, env],
    ['advisory', { source: 'advisory', email: 'kunde@firma.dk' }, {}, env],
    ['too many rows', realEmail, { recent: 4 }, env],
    ['dry run', realEmail, {}, { ...env, LEAD_MAIL_DRY_RUN: 'true' }],
  ])('sends no customer mail: %s', async (_n, over, opts, e) => {
    const { f, resend } = setup(row(over as Partial<LeadRow>), opts);
    const res = await handleNotify(req({ id: ID }), e, f, NOW);
    expect(res.status).toBe(200);
    expect(resend().filter((m) => m.subject === 'Vi har modtaget din tilmelding')).toHaveLength(0);
    if (e.LEAD_MAIL_DRY_RUN) expect(resend()).toHaveLength(0);
  });
  it('mentions the rate limit in the internal mail', async () => {
    const { f, resend } = setup(row(realEmail), { recent: 4 });
    await handleNotify(req({ id: ID }), env, f, NOW);
    expect(resend()[0].text).toContain('Bekræftelse ikke sendt: for mange tilmeldinger fra samme adresse');
  });
  it('rejects a row that already has a confirmation or is older than 10 minutes', async () => {
    for (const over of [{ ...realEmail, confirmation_sent_at: NOW.toISOString() }, { ...realEmail, created_at: new Date(NOW.getTime() - 11 * 60_000).toISOString() }]) {
      const { f, resend } = setup(row(over));
      const res = await handleNotify(req({ id: ID }), env, f, NOW);
      expect(res.status).toBe(410);
      expect(resend()).toHaveLength(0);
    }
  });
  it('without RESEND_API_KEY answers success and sends nothing', async () => {
    const { f, calls } = setup(row(realEmail));
    const res = await handleNotify(req({ id: ID }), { ...env, RESEND_API_KEY: undefined }, f, NOW);
    expect(await res.json()).toMatchObject({ success: true });
    expect(calls.filter((c) => c.url.includes('resend'))).toHaveLength(0);
  });
  it('old v5 payload without id gives an internal mail only', async () => {
    const { f, resend } = setup(null);
    const res = await handleNotify(req({ name: 'Mette', email: 'kunde@firma.dk', message: 'Hej', source: 'contact_form', language: 'da' }), env, f, NOW);
    expect(res.status).toBe(200);
    expect(resend()).toHaveLength(1);
    expect(resend()[0].subject).toBe('Ny henvendelse fra Mette');
  });
  it('dry run only logs', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const { f, resend } = setup(row(realEmail));
    const res = await handleNotify(req({ id: ID }), { ...env, LEAD_MAIL_DRY_RUN: 'true' }, f, NOW);
    expect(await res.json()).toEqual({ success: true, dryRun: true });
    expect(resend()).toHaveLength(0);
    expect(log.mock.calls.join()).not.toContain('kunde@firma.dk');
  });
  it('internal failure gives 500, customer failure still 200 without marking', async () => {
    const a = setup(row(realEmail), { resend: 500 });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await handleNotify(req({ id: ID }), env, a.f, NOW)).status).toBe(500);
    const calls: string[] = [];
    const f = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      if (init?.method === 'PATCH') calls.push('patch');
      if (u.includes('resend')) return new Response('x', { status: JSON.parse(String(init?.body)).to[0] === 'revisor@aplusrevision.dk' ? 200 : 500 });
      if (u.includes('id=eq.')) return new Response(JSON.stringify([row(realEmail)]));
      return new Response('[]');
    }) as unknown as typeof fetch;
    expect((await handleNotify(req({ id: ID }), env, f, NOW)).status).toBe(200);
    expect(calls).toEqual([]);
  });
});

describe('list-website-signups handler', () => {
  const lenv = { WEBSITE_LEADS_READ_TOKEN: 'test-token', SUPABASE_URL: 'https://db.example', SUPABASE_SERVICE_ROLE_KEY: 'test-service' };
  const get = (headers: Record<string, string> = {}, qs = '', method = 'GET') => new Request(`https://f.example/list${qs}`, { method, headers });
  const ok = () => vi.fn(async () => new Response('[{"id":"1"}]')) as unknown as typeof fetch;

  it('rejects wrong tokens, missing secret and other methods', async () => {
    expect((await handleList(get(), lenv, ok())).status).toBe(401);
    expect((await handleList(get({ Authorization: 'Bearer nope' }), lenv, ok())).status).toBe(401);
    expect((await handleList(get({ Authorization: 'Bearer test-token' }), { ...lenv, WEBSITE_LEADS_READ_TOKEN: undefined }, ok())).status).toBe(503);
    expect((await handleList(get({ Authorization: 'Bearer test-token' }, '', 'POST'), lenv, ok())).status).toBe(405);
  });
  it('returns only the agreed columns, newest first, limited to 200', async () => {
    const f = ok();
    const res = await handleList(get({ Authorization: 'Bearer test-token' }, '?limit=999&before=2026-12-15T10:00:00Z'), lenv, f);
    expect(await res.json()).toEqual({ version: 1, items: [{ id: '1' }] });
    const url = decodeURIComponent((f as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as string);
    expect(url).toContain('select=id,created_at,status,source,name,email,phone,company,language,lead_data');
    expect(url).not.toContain('message');
    expect(url).toContain('limit=200');
    expect(url).toContain('order=created_at.desc');
    expect(url).toContain('source=in.(signup,annual_accounts)');
    expect(url).toContain('created_at=lt.2026-12-15T10:00:00.000Z');
  });
});

describe('anti-abuse', () => {
  const sendsCustomer = (m: Array<{ subject: string }>) => m.some((x) => x.subject === 'Vi har modtaget din tilmelding');
  const withData = (mut: (d: LeadData) => void) => {
    const d = leadData({ contact: { name: 'Mette Fjord', email: 'kunde@firma.dk', phone: '1' } });
    mut(d);
    return row({ email: 'kunde@firma.dk', lead_data: d });
  };

  it.each([
    ['unknown tier', (d: LeadData) => { d.companies[0].tier = 61; }],
    ['unknown type', (d: LeadData) => { d.companies[1].type = 'a-s'; }],
    ['unknown program', (d: LeadData) => { d.companies[0].program = 'Evil'; }],
    ['add-on without the no-program choice', (d: LeadData) => { d.companies[0].economicAddon = true; d.companies[0].monthlyExVat = 1595; d.totals.monthlyExVat = 1595; }],
    ['changed price', (d: LeadData) => { d.companies[0].monthlyExVat = 1; d.totals.monthlyExVat = 1; }],
    ['unknown service', (d: LeadData) => { (d.companies[0] as { service: string }).service = 'gratis'; }],
    ['too many companies', (d: LeadData) => { d.companies = Array.from({ length: 6 }, () => d.companies[1]); }],
    ['url in company name', (d: LeadData) => { d.companies[0].name = 'Se https://evil.example/x'; }],
    ['domain in company name', (d: LeadData) => { d.companies[0].name = 'win-prize.ru ApS'; }],
    ['address in contact name', (d: LeadData) => { d.contact.name = 'a@b.dk'; }],
    ['bad meeting text', (d: LeadData) => { d.meeting = { wish: 'x', wishText: 'klik her nu' }; }],
  ])('internal mail only for %s', async (_n, mut) => {
    const { f, resend } = setup(withData(mut));
    const res = await handleNotify(req({ id: ID }), env, f, NOW);
    expect(res.status).toBe(200);
    expect(resend()).toHaveLength(1);
    expect(sendsCustomer(resend())).toBe(false);
    expect(resend()[0].text).toContain('Bekræftelse ikke sendt');
  });

  it('skips the customer mail when the site flags a bot', async () => {
    for (const flags of [{ honeypot: true }, { tooFast: true }]) {
      const { f, resend } = setup(withData((d) => { d.flags = flags; }));
      await handleNotify(req({ id: ID }), env, f, NOW);
      expect(sendsCustomer(resend())).toBe(false);
      expect(resend()).toHaveLength(1);
    }
  });

  it('sends a valid signup', async () => {
    const { f, resend } = setup(withData(() => {}));
    await handleNotify(req({ id: ID }), env, f, NOW);
    expect(sendsCustomer(resend())).toBe(true);
  });

  it('applies the global hourly and daily caps, configurable by env', async () => {
    const stamp = (min: number) => ({ confirmation_sent_at: new Date(NOW.getTime() - min * 60_000).toISOString() });
    const hour = Array.from({ length: 20 }, () => stamp(5));
    const a = setup(withData(() => {}), { sent: hour });
    await handleNotify(req({ id: ID }), env, a.f, NOW);
    expect(sendsCustomer(a.resend())).toBe(false);
    expect(a.resend()[0].text).toContain('loftet');

    const day = Array.from({ length: 60 }, (_, i) => stamp(120 + i));
    const b = setup(withData(() => {}), { sent: day });
    await handleNotify(req({ id: ID }), env, b.f, NOW);
    expect(sendsCustomer(b.resend())).toBe(false);

    const c = setup(withData(() => {}), { sent: Array.from({ length: 2 }, () => stamp(5)) });
    await handleNotify(req({ id: ID }), { ...env, LEAD_MAIL_MAX_PER_HOUR: '2' }, c.f, NOW);
    expect(sendsCustomer(c.resend())).toBe(false);

    const d = setup(withData(() => {}), { sent: Array.from({ length: 19 }, () => stamp(5)) });
    await handleNotify(req({ id: ID }), env, d.f, NOW);
    expect(sendsCustomer(d.resend())).toBe(true);
  });

  it('escapes and limits every user value in both mails', () => {
    const d = leadData();
    d.companies[0].name = `<b>${'x'.repeat(500)}</b>`;
    d.contact.name = '"><script>alert(1)</script>';
    d.companies[0].program = '<i>p</i>';
    const r = row({ lead_data: d });
    const internal = buildInternalMail(r, { test: false });
    const customer = buildCustomerMail(r);
    for (const m of [internal.html, customer.html]) {
      expect(m).not.toMatch(/<script|<b>|<i>/);
    }
    expect(internal.text).not.toContain('x'.repeat(201));
    expect(customer.text).not.toContain('x'.repeat(201));
  });
});
