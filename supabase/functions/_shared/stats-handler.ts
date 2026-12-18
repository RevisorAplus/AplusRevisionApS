import { readBearer, safeEqual, type ServiceEnv } from './auth.ts';

const HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: HEADERS });
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const UTM_RE = /^[a-z0-9._-]{1,64}$/;
const PAGE = 1000;

export const FUNNEL = [
  { step: 'forside', label: 'Besøg på siden' },
  { step: 'ydelser', label: 'Ydelser' },
  { step: 'virksomheder', label: 'Virksomheder' },
  { step: 'program', label: 'Regnskabsprogram' },
  { step: 'vilkaar', label: 'Vilkår' },
  { step: 'moede', label: 'Opstartsmøde' },
  { step: 'tilmelding', label: 'Tilmelding sendt' },
] as const;

export interface EventRow {
  visit_id: string;
  event: string;
  path?: string | null;
  step?: string | null;
  created_at: string;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  device?: string | null;
  flow?: string | null;
  test?: boolean;
}

type FlowKey = 'komplet' | 'aarsregnskab' | 'blandet';

function isFlow(value: string | null | undefined): value is FlowKey {
  return value === 'komplet' || value === 'aarsregnskab' || value === 'blandet';
}

/** Latest signup step per visit. Ydelser is only the flow when no later step exists. */
export function signupFlows(rows: EventRow[]): Record<FlowKey, number> {
  const byVisit = new Map<string, EventRow[]>();
  for (const row of rows) {
    if (row.event !== 'signup_step') continue;
    const list = byVisit.get(row.visit_id) ?? [];
    list.push(row);
    byVisit.set(row.visit_id, list);
  }
  const counts: Record<FlowKey, number> = { komplet: 0, aarsregnskab: 0, blandet: 0 };
  for (const list of byVisit.values()) {
    const later = list
      .filter((row) => row.step && row.step !== 'ydelser' && isFlow(row.flow))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const start = list
      .filter((row) => row.step === 'ydelser' && isFlow(row.flow))
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    const flow = later[0]?.flow ?? start[0]?.flow;
    if (isFlow(flow)) counts[flow] += 1;
  }
  return counts;
}

export function copenhagenToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Copenhagen',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function copenhagenDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return copenhagenToday(date);
}

export function addDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysInclusive(from: string, to: string): number {
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`);
  return Math.round(ms / 86_400_000) + 1;
}

function validDay(value: string): boolean {
  if (!DAY.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function copenhagenMidnightUtc(isoDate: string): Date {
  for (const offset of ['+01:00', '+02:00']) {
    const guess = new Date(`${isoDate}T00:00:00${offset}`);
    if (copenhagenDate(guess.toISOString()) === isoDate) {
      const hour = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Copenhagen',
        hour: '2-digit',
        minute: '2-digit',
        hourCycle: 'h23',
      }).format(guess);
      if (hour === '00:00') return guess;
    }
  }
  return new Date(`${isoDate}T00:00:00+01:00`);
}

function eachDate(from: string, to: string): string[] {
  const out: string[] = [];
  let cursor = from;
  while (cursor <= to && out.length <= 366) {
    out.push(cursor);
    cursor = addDays(cursor, 1);
  }
  return out;
}

function unique(rows: EventRow[]) {
  return new Set(rows.map((row) => row.visit_id)).size;
}

/** Samme tal som SQL-funktionen public.site_funnel: unikke besøg pr. dag og pr. trin, uden test=true. */
export function aggregateEvents(rows: EventRow[], from: string, to: string, utm: string | null) {
  const clean = rows.filter((row) => {
    if (row.test === true) return false;
    const day = copenhagenDate(row.created_at);
    if (!day || day < from || day > to) return false;
    if (utm && (row.utm_source ?? '') !== utm) return false;
    return true;
  });
  const days = eachDate(from, to).map((date) => {
    const onDay = clean.filter((row) => copenhagenDate(row.created_at) === date);
    return {
      date,
      visits: unique(onDay.filter((row) => row.event === 'page_view')),
      page_views: onDay.filter((row) => row.event === 'page_view').length,
      signup_started: unique(onDay.filter((row) => row.event === 'signup_step')),
      signup_submitted: unique(onDay.filter((row) => row.event === 'signup_submit')),
    };
  });
  const funnel = FUNNEL.map(({ step, label }) => {
    const matching = step === 'forside'
      ? clean.filter((row) => row.event === 'page_view')
      : step === 'tilmelding'
        ? clean.filter((row) => row.event === 'signup_submit')
        : step === 'ydelser'
          ? clean.filter((row) => row.event === 'signup_step')
          : clean.filter((row) => row.event === 'signup_step' && row.step === step);
    return { step, label, visits: unique(matching) };
  });
  const byPath = new Map<string, Set<string>>();
  for (const row of clean) {
    if (row.event !== 'page_view' || !row.path) continue;
    const set = byPath.get(row.path) ?? new Set<string>();
    set.add(row.visit_id);
    byPath.set(row.path, set);
  }
  const pages = [...byPath.entries()]
    .map(([path, visits]) => ({ path, visits: visits.size }))
    .sort((a, b) => b.visits - a.visits || a.path.localeCompare(b.path))
    .slice(0, 20);
  const bySource = new Map<string, { utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; visits: Set<string>; signups: Set<string> }>();
  for (const row of clean) {
    const key = `${row.utm_source ?? ''}\0${row.utm_medium ?? ''}\0${row.utm_campaign ?? ''}`;
    const group = bySource.get(key) ?? {
      utm_source: row.utm_source ?? null,
      utm_medium: row.utm_medium ?? null,
      utm_campaign: row.utm_campaign ?? null,
      visits: new Set<string>(),
      signups: new Set<string>(),
    };
    group.visits.add(row.visit_id);
    if (row.event === 'signup_submit') group.signups.add(row.visit_id);
    bySource.set(key, group);
  }
  const sources = [...bySource.values()]
    .map((group) => ({
      utm_source: group.utm_source,
      utm_medium: group.utm_medium,
      utm_campaign: group.utm_campaign,
      visits: group.visits.size,
      signups: group.signups.size,
    }))
    .sort((a, b) => b.visits - a.visits || String(a.utm_source).localeCompare(String(b.utm_source)));
  const deviceOf = new Map<string, { device: string; at: string }>();
  for (const row of clean) {
    const device = row.device === 'mobil' || row.device === 'computer' ? row.device : '';
    if (!device) continue;
    const prev = deviceOf.get(row.visit_id);
    if (!prev || row.created_at < prev.at) deviceOf.set(row.visit_id, { device, at: row.created_at });
  }
  const devices = { mobil: 0, computer: 0 };
  for (const value of deviceOf.values()) {
    if (value.device === 'mobil') devices.mobil += 1;
    if (value.device === 'computer') devices.computer += 1;
  }
  return { days, funnel, pages, sources, devices, flows: signupFlows(clean) };
}

async function fetchEvents(env: ServiceEnv, from: string, to: string, utm: string | null, fetchFn: typeof fetch): Promise<EventRow[] | Response> {
  const start = copenhagenMidnightUtc(from).toISOString();
  const end = copenhagenMidnightUtc(addDays(to, 1)).toISOString();
  const filter = [
    'select=visit_id,event,path,step,flow,created_at,utm_source,utm_medium,utm_campaign,device,test',
    'test=eq.false',
    `created_at=gte.${encodeURIComponent(start)}`,
    `created_at=lt.${encodeURIComponent(end)}`,
    'order=created_at.asc',
  ];
  if (utm) filter.push(`utm_source=eq.${encodeURIComponent(utm)}`);
  const base = `${env.SUPABASE_URL!.replace(/\/$/, '')}/rest/v1/site_events?${filter.join('&')}`;
  const headers = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY!,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
  };
  const rows: EventRow[] = [];
  for (let offset = 0; offset <= 100_000; offset += PAGE) {
    const response = await fetchFn(`${base}&limit=${PAGE}&offset=${offset}`, { headers });
    if (!response.ok) {
      console.error('site-stats failed', response.status);
      return json({ error: 'upstream error' }, 502);
    }
    const batch = await response.json() as unknown;
    if (!Array.isArray(batch)) return json({ error: 'upstream error' }, 502);
    rows.push(...batch as EventRow[]);
    if (batch.length < PAGE) break;
  }
  return rows;
}

/** Read-only besøgstal. Samme adgang som list-website-signups: bearer WEBSITE_LEADS_READ_TOKEN. */
export async function handleStats(req: Request, env: ServiceEnv, fetchFn: typeof fetch): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'method not allowed' }, 405);
  if (!env.WEBSITE_LEADS_READ_TOKEN) return json({ error: 'not configured' }, 503);
  if (!safeEqual(readBearer(req), env.WEBSITE_LEADS_READ_TOKEN)) return json({ error: 'unauthorized' }, 401);
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 503);

  const url = new URL(req.url);
  const fromQ = url.searchParams.get('from');
  const toQ = url.searchParams.get('to');
  const utmQ = url.searchParams.get('utm_source');
  if (utmQ !== null && !UTM_RE.test(utmQ)) return json({ error: 'bad request' }, 400);
  let from: string;
  let to: string;
  if (fromQ === null && toQ === null) {
    to = copenhagenToday();
    from = addDays(to, -29);
  } else if (fromQ && toQ && validDay(fromQ) && validDay(toQ) && fromQ <= toQ && daysInclusive(fromQ, toQ) <= 366) {
    from = fromQ;
    to = toQ;
  } else {
    return json({ error: 'bad request' }, 400);
  }

  const fetched = await fetchEvents(env, from, to, utmQ, fetchFn);
  if (fetched instanceof Response) return fetched;
  return json({ version: 1, from, to, ...aggregateEvents(fetched, from, to, utmQ) });
}
