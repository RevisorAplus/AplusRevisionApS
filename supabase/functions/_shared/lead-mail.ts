// Pure helpers for the lead mails. No Deno APIs, so Vitest can import this file.

export const NBSP = '\u00a0';
export const INTERNAL_TO = 'revisor@aplusrevision.dk';
export const DEFAULT_FROM = 'A+ Revision <tilmelding@aplusrevision.dk>';
export const SIGNUP_SOURCES = ['signup', 'annual_accounts'];

/** Copy of src/lib/pricing.ts. lead-mail.test.ts fails if the two drift apart. */
export const PRICE_TABLE = {
  tiers: [
    [30, 795], [40, 995], [60, 1495], [80, 1995], [100, 2495], [150, 3595], [200, 4695], [250, 5795],
    [300, 6895], [400, 8795], [500, 10695], [750, 15495], [1000, 20195],
  ] as Array<[number, number]>,
  annual: { enkeltmand: 3995, aps: 5995, holding: 1995 } as Record<string, number>,
  includedEmployees: 5,
  extraEmployee: 195,
  economicAddon: 100,
};

export const KNOWN_PROGRAMS = ['Dinero', 'Billy', 'e-conomic', 'Jeg har intet regnskabsprogram'];
export const NO_PROGRAM = 'Jeg har intet regnskabsprogram';
export const MAX_COMPANIES = 5;

export interface LeadCompany {
  name: string; cvr: string; form?: string; address?: string; zip?: string; city?: string;
  service: 'komplet' | 'aarsregnskab';
  tier?: number; employees?: number; program?: string; economicAddon?: boolean; monthlyExVat?: number;
  type?: string; fiscalYear?: string; existingCustomer?: boolean; oneTimeExVat?: number;
}

export interface LeadData {
  version: number; kind: string; test: boolean;
  contact: { name: string; email: string; phone: string };
  companies: LeadCompany[];
  totals: { monthlyExVat: number; oneTimeExVat: number; monthlyInclVat: number; oneTimeInclVat: number };
  terms?: { accepted: boolean; acceptedAt: string; annualBinding6Months: boolean };
  meeting?: { wish: string; wishText: string };
  flags?: { honeypot?: boolean; tooFast?: boolean };
  source?: { page: string; prefill: string };
}

export interface LeadRow {
  id?: string; name?: string; email?: string; phone?: string; company?: string; message?: string;
  source?: string; language?: string; created_at?: string; status?: string;
  lead_data?: LeadData | null; confirmation_sent_at?: string | null;
}

export const escapeHtml = (s: unknown) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** One line only: strips CR/LF and control characters and limits the length. */
export const oneLine = (s: unknown, max = 200) =>
  // eslint-disable-next-line no-control-regex
  String(s ?? '').replace(/[\r\n\u0000-\u001f\u2028\u2029]+/g, ' ').trim().slice(0, max);

export const clip = (s: unknown, max = 5000) => String(s ?? '').slice(0, max);

export function kr(n: number, decimals = 0) {
  const v = new Intl.NumberFormat('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(Number(n) || 0);
  return `${v}${NBSP}kr.`;
}

export function dkDate(iso: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : iso;
}

export function dkDateTime(iso: string | undefined) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return oneLine(iso);
  const f = new Intl.DateTimeFormat('da-DK', { timeZone: 'Europe/Copenhagen', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.day}-${p.month}-${p.year} ${p.hour}:${p.minute}`;
}

export function isReservedAddress(email: string) {
  const domain = String(email).toLowerCase().split('@')[1] ?? '';
  return (
    ['example.com', 'example.org', 'example.net'].some((d) => domain === d || domain.endsWith(`.${d}`)) ||
    /\.(example|test|invalid|localhost)$/.test(domain) ||
    domain === 'localhost' || domain === ''
  );
}

/** True for anything that looks like a link or an address. User input must never carry those into a mail. */
export const looksLikeUrl = (s: unknown) => /(https?:|ftp:|www\.|@|[a-z0-9-]+\.(com|dk|net|org|io|ru|xyz|top|info|biz|me|co|de|se|no|uk|cn|tk|ly|link|click)\b)/i.test(String(s ?? ''));

const text = (v: unknown, max: number, min = 1): v is string =>
  // eslint-disable-next-line no-control-regex
  typeof v === 'string' && v.length >= min && v.length <= max && !/[\u0000-\u001f<>]/.test(v) && !looksLikeUrl(v);
const isInt = (v: unknown, min: number, max: number): v is number => Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Returns '' when the structured data matches the price list and shape exactly, otherwise a short reason. */
export function validateLeadData(d: unknown, rowEmail: string): string {
  if (!d || typeof d !== 'object') return 'ikke et objekt';
  const x = d as LeadData;
  if (x.version !== 1 || x.kind !== 'signup') return 'ukendt version';
  if (!Array.isArray(x.companies) || x.companies.length < 1 || x.companies.length > MAX_COMPANIES) return 'antal virksomheder';
  if (!/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(rowEmail) || rowEmail.length > 254) return 'e-mail';
  if (!text(x.contact?.name, 100)) return 'kontaktperson';
  let monthly = 0;
  let once = 0;
  for (const c of x.companies) {
    if (!c || typeof c !== 'object') return 'virksomhed';
    if (!text(c.name, 200) || !/^\d{8}$/.test(String(c.cvr))) return 'navn eller CVR';
    for (const f of [c.form, c.address, c.zip, c.city]) if (f !== undefined && f !== '' && !text(f, 200)) return 'adresse';
    if (c.service === 'komplet') {
      if (!PRICE_TABLE.tiers.some(([m]) => m === c.tier)) return 'ukendt trin';
      if (!isInt(c.employees, 0, 999)) return 'ansatte';
      if (!KNOWN_PROGRAMS.includes(String(c.program))) return 'program';
      if (typeof c.economicAddon !== 'boolean' || (c.economicAddon && c.program !== NO_PROGRAM)) return 'tilvalg';
      if (c.monthlyExVat !== expectedAmount(c)) return 'pris';
      monthly += c.monthlyExVat;
    } else if (c.service === 'aarsregnskab') {
      if (!(c.type && c.type in PRICE_TABLE.annual)) return 'ukendt type';
      if (!text(c.fiscalYear, 40) || typeof c.existingCustomer !== 'boolean') return 'regnskabsår';
      if (c.oneTimeExVat !== expectedAmount(c)) return 'pris';
      once += c.oneTimeExVat;
    } else return 'ukendt ydelse';
  }
  const t = x.totals;
  if (!t || t.monthlyExVat !== monthly || t.oneTimeExVat !== once) return 'totaler';
  if (x.meeting !== undefined && !(typeof x.meeting.wishText === 'string' && /^[\p{L}]{3,12} \d{2}-\d{2}-\d{4} kl\. \d{2}:\d{2}$/u.test(x.meeting.wishText))) return 'mødetid';
  return '';
}

export const isTestRow = (row: LeadRow) => row.status === 'test' || row.lead_data?.test === true;
export const isSignup = (row: LeadRow) => SIGNUP_SOURCES.includes(String(row.source)) && !!row.lead_data && Array.isArray(row.lead_data.companies);

const SERVICE_NAME = { komplet: 'Komplet regnskabspakke', aarsregnskab: 'Årsregnskab' } as const;
const TYPE_NAME: Record<string, string> = { enkeltmand: 'Enkeltmand', aps: 'ApS', holding: 'Holding' };

export function companyService(c: LeadCompany) {
  if (c.service === 'komplet') return `${SERVICE_NAME.komplet}, op til ${Number(c.tier) || 0} bilag`;
  return `${SERVICE_NAME.aarsregnskab}, ${TYPE_NAME[c.type ?? ''] ?? oneLine(c.type)}`;
}

function companyAmount(c: LeadCompany) {
  return c.service === 'komplet' ? `${kr(c.monthlyExVat ?? 0, 2)} pr.${NBSP}måned ekskl.${NBSP}moms` : `${kr(c.oneTimeExVat ?? 0, 2)} i engangsbeløb ekskl.${NBSP}moms`;
}

export function expectedAmount(c: LeadCompany) {
  if (c.service === 'aarsregnskab') return PRICE_TABLE.annual[c.type ?? ''];
  const tier = PRICE_TABLE.tiers.find(([max]) => max === c.tier);
  if (!tier) return undefined;
  const extra = Math.max(0, (c.employees ?? 0) - PRICE_TABLE.includedEmployees) * PRICE_TABLE.extraEmployee;
  return tier[1] + extra + (c.economicAddon ? PRICE_TABLE.economicAddon : 0);
}

export function priceDeviates(d: LeadData) {
  const sum = (key: 'monthly' | 'oneTime') =>
    d.companies.reduce((a, c) => a + ((key === 'monthly' ? c.monthlyExVat : c.oneTimeExVat) ?? 0), 0);
  const perCompany = d.companies.some((c) => {
    const exp = expectedAmount(c);
    const got = c.service === 'komplet' ? c.monthlyExVat : c.oneTimeExVat;
    return exp === undefined || got !== exp;
  });
  const totals = Math.abs(sum('monthly') - d.totals.monthlyExVat) > 0.005 || Math.abs(sum('oneTime') - d.totals.oneTimeExVat) > 0.005;
  return perCompany || totals;
}

export interface Mail { subject: string; text: string; html: string }

function companyBlock(c: LeadCompany, n: number) {
  const lines: Array<[string, string]> = [
    ['Navn', oneLine(c.name)], ['CVR', oneLine(c.cvr, 12)], ['Ydelse', companyService(c)],
    ['Adresse', oneLine(`${c.address ?? ''}, ${c.zip ?? ''} ${c.city ?? ''}`, 300)],
  ];
  if (c.form) lines.push(['Virksomhedsform', oneLine(c.form)]);
  if (c.service === 'komplet') {
    lines.push(['Ansatte på løn', String(Number(c.employees) || 0)], ['Regnskabsprogram', oneLine(c.program)]);
    if (c.economicAddon) lines.push(['Tilvalg', 'e-conomic-bruger']);
  } else {
    lines.push(['Regnskabsår', oneLine(c.fiscalYear)], ['Eksisterende kunde', c.existingCustomer ? 'Ja' : 'Nej']);
  }
  lines.push(['Beløb', companyAmount(c)]);
  return { title: `Virksomhed ${n}`, lines };
}

export interface InternalOptions { test: boolean; notes?: string[] }

export function buildInternalMail(row: LeadRow, o: InternalOptions): Mail {
  const d = row.lead_data;
  const tag = o.test ? '[TEST] ' : '';
  const notes = [...(o.notes ?? [])];
  let subject: string;
  const sections: Array<{ title: string; lines: Array<[string, string]> }> = [];

  if (d && isSignup(row)) {
    const names = d.companies.map((c) => oneLine(c.name)).join(' + ');
    const pack = d.companies.map(companyService).join(', ');
    subject = `${tag}Ny tilmelding: ${names} (${pack})`;
    sections.push({ title: 'Kontaktperson', lines: [['Navn', oneLine(d.contact?.name ?? row.name)], ['E-mail', oneLine(d.contact?.email ?? row.email, 254)], ['Telefon', oneLine(d.contact?.phone ?? row.phone, 50)]] });
    d.companies.forEach((c, i) => sections.push(companyBlock(c, i + 1)));
    sections.push({
      title: 'Beløb',
      lines: [
        ['Pr. måned ekskl. moms', kr(d.totals.monthlyExVat, 2)], ['Engangsbeløb ekskl. moms', kr(d.totals.oneTimeExVat, 2)],
        ['Pr. måned inkl. moms', kr(d.totals.monthlyInclVat, 2)], ['Engangsbeløb inkl. moms', kr(d.totals.oneTimeInclVat, 2)],
      ],
    });
    if (d.meeting) sections.push({ title: 'Opstartsmøde', lines: [['Ønsket tid', oneLine(d.meeting.wishText, 100)]] });
    if (d.terms?.annualBinding6Months) notes.push('6 måneders binding efter udarbejdet årsregnskab.');
    if (priceDeviates(d)) notes.push('Pris afviger fra prislisten');
    sections.push({ title: 'Kilde', lines: [['Side', oneLine(d.source?.page, 100)], ['Forudfyldt', oneLine(d.source?.prefill, 100)], ['Sprog', oneLine(row.language, 10)], ['Modtaget', dkDateTime(row.created_at)]] });
  } else {
    subject = `${tag}Ny henvendelse fra ${oneLine(row.name, 100) || 'ukendt'}`;
    sections.push({
      title: 'Henvendelse',
      lines: [['Navn', oneLine(row.name)], ['E-mail', oneLine(row.email, 254)], ['Telefon', oneLine(row.phone, 50)], ['Virksomhed', oneLine(row.company)], ['Kilde', oneLine(row.source, 50)], ['Sprog', oneLine(row.language, 10)]],
    });
    sections.push({ title: 'Besked', lines: [['', clip(row.message)]] });
  }

  const text = [
    ...(o.test ? ['TESTTILMELDING. Der er ikke sendt bekræftelse til kunden.', ''] : []),
    ...sections.flatMap((s) => [s.title, ...s.lines.map(([k, v]) => (k ? `${k}: ${v}` : v)), '']),
    ...(notes.length ? ['Bemærkninger', ...notes, ''] : []),
  ].join('\n');
  const html = [
    '<div style="font-family:Arial,sans-serif;font-size:15px;color:#14233a">',
    ...(o.test ? ['<p><strong>Testtilmelding.</strong> Der er ikke sendt bekræftelse til kunden.</p>'] : []),
    ...sections.map((s) => `<h3 style="margin:18px 0 6px">${escapeHtml(s.title)}</h3><table style="border-collapse:collapse">${s.lines.map(([k, v]) => `<tr>${k ? `<td style="padding:2px 14px 2px 0;color:#52606d;vertical-align:top">${escapeHtml(k)}</td>` : ''}<td style="padding:2px 0;white-space:pre-wrap">${escapeHtml(v)}</td></tr>`).join('')}</table>`),
    ...(notes.length ? [`<h3 style="margin:18px 0 6px">Bemærkninger</h3><ul>${notes.map((n) => `<li>${escapeHtml(n)}</li>`).join('')}</ul>`] : []),
    '</div>',
  ].join('');
  return { subject: oneLine(subject, 300), text, html };
}

export function buildCustomerMail(row: LeadRow): Mail {
  const d = row.lead_data as LeadData;
  const first = oneLine(d.contact?.name ?? row.name, 100).split(' ')[0] || '';
  const hasKomplet = d.companies.some((c) => c.service === 'komplet');
  const hasAnnual = d.companies.some((c) => c.service === 'aarsregnskab');

  const items = d.companies.map((c) => `${oneLine(c.name)} (CVR ${oneLine(c.cvr, 12)}): ${companyService(c)}, ${companyAmount(c)}`);
  const steps: string[] = ['Du får en separat mail med link til din kundeside.'];
  if (hasKomplet) {
    steps.push(`Vi bekræfter tiden til opstartsmødet på mail. Her møder du din faste kontaktperson, og vi gennemgår bilag, bank og moms.`);
    steps.push(`Vi overtager bogføringen. Du får en faktura den 1. i måneden for den forrige måned, med 8${NBSP}dages betalingsfrist.${hasAnnual ? ` Årsregnskab faktureres bagefter, med 8${NBSP}dages betalingsfrist.` : ''}`);
  } else {
    steps.push('Vi udarbejder årsregnskabet, når vi har modtaget materialet.');
    steps.push(`Årsregnskabet faktureres bagefter, med 8${NBSP}dages betalingsfrist. Der er 6 måneders binding efter udarbejdet årsregnskab, medmindre du allerede har været kunde i over 6 måneder.`);
  }
  const wish = hasKomplet && d.meeting ? `Ønsket tid til opstartsmøde: ${oneLine(d.meeting.wishText, 100)}. Vi bekræfter tiden på mail.` : '';
  const closing = `Du betaler ikke på forhånd. Har du spørgsmål, kan du svare på denne mail eller ringe på +45${NBSP}50${NBSP}29${NBSP}51${NBSP}59.`;
  const signature = 'A+ Revision ApS, Lyngbyvej 83A, 2100 København Ø, revisor@aplusrevision.dk';
  const intro = 'Tak for din tilmelding til A+ Revision. Vi har modtaget den og vender tilbage hurtigst muligt.';

  const text = [
    `Hej ${first},`, '', intro, '', 'Du har tilmeldt:', ...items.map((i) => `- ${i}`), '',
    ...(wish ? [wish, ''] : []),
    'Sådan går det videre:', ...steps.map((s, i) => `${i + 1}. ${s}`), '', closing, '', signature,
  ].join('\n');
  const html = [
    '<div style="font-family:Arial,sans-serif;font-size:16px;line-height:1.5;color:#14233a">',
    `<p>Hej ${escapeHtml(first)},</p><p>${escapeHtml(intro)}</p>`,
    `<p><strong>Du har tilmeldt:</strong></p><ul>${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`,
    ...(wish ? [`<p>${escapeHtml(wish)}</p>`] : []),
    `<p><strong>Sådan går det videre:</strong></p><ol>${steps.map((s) => `<li>${escapeHtml(s)}</li>`).join('')}</ol>`,
    `<p>${escapeHtml(closing)}</p><p>${escapeHtml(signature)}</p></div>`,
  ].join('');
  return { subject: 'Vi har modtaget din tilmelding', text, html };
}
