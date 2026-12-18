const ALLOWED_ORIGINS = new Set(['https://www.aplusrevision.dk', 'https://aplusrevision.dk']);
const MAX_BODY = 2048;
const MAX_PER_MINUTE = 60;
const MAX_PER_VISIT = 200;
const EVENTS = new Set(['page_view', 'signup_step', 'signup_submit', 'contact_submit', 'advisory_submit']);
const STEPS = new Set(['ydelser', 'virksomheder', 'program', 'vilkaar', 'moede']);
const FLOWS = new Set(['komplet', 'aarsregnskab', 'blandet']);
const DEVICES = new Set(['mobil', 'computer']);
const UTM_RE = /^[a-z0-9._-]{1,64}$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const FIELDS = new Set([
  'visit_id', 'event', 'path', 'step', 'step_index', 'flow',
  'utm_source', 'utm_medium', 'utm_campaign', 'referrer_host', 'device', 'test',
]);

/** Known pages plus /ukendt. Must stay aligned with PUBLIC_PATHS in src/seo.ts. */
export const SITE_PATHS = new Set([
  '/',
  '/ydelser',
  '/bogforing',
  '/moms',
  '/loen',
  '/aarsregnskab',
  '/aarsregnskab/bestil',
  '/raadgivning',
  '/raadgivning/book',
  '/priser',
  '/skat-frister',
  '/om-os',
  '/kontakt',
  '/privatlivspolitik',
  '/tilmelding',
  '/vilkaar-og-betingelser',
  '/databehandleraftale',
  '/ukendt',
]);

export interface TrackEnv {
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

type Row = {
  visit_id: string;
  event: string;
  path?: string;
  step?: string;
  step_index?: number;
  flow?: string;
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  referrer_host?: string;
  device: string;
  test: boolean;
};

const limitState = {
  day: '',
  salt: '',
  buckets: new Map<string, { window: number; count: number }>(),
  visits: new Map<string, number>(),
};

export function resetTrackStateForTests() {
  limitState.day = '';
  limitState.salt = '';
  limitState.buckets.clear();
  limitState.visits.clear();
}

function empty(status: number, origin = '') {
  const headers = new Headers();
  if (origin) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'content-type');
  }
  return new Response(null, { status, headers });
}

function ensureSalt() {
  const day = new Date().toISOString().slice(0, 10);
  if (limitState.day !== day) {
    limitState.day = day;
    limitState.salt = crypto.randomUUID();
    limitState.buckets.clear();
    if (limitState.visits.size > 20_000) limitState.visits.clear();
  }
}

async function hashClient(ip: string) {
  ensureSalt();
  const data = new TextEncoder().encode(`${limitState.salt}|${ip}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

function present(value: unknown) {
  return value !== undefined && value !== null;
}

function utm(value: unknown): string | undefined | null {
  if (!present(value)) return undefined;
  if (typeof value !== 'string' || !UTM_RE.test(value)) return null;
  return value;
}

function referrer(value: unknown): string | undefined | null {
  if (!present(value)) return undefined;
  if (typeof value !== 'string' || value.length > 100 || value.length < 1) return null;
  if (!/^[a-z0-9.-]+$/.test(value)) return null;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(value) || value.includes(':')) return null;
  if (value === 'aplusrevision.dk' || value.endsWith('.aplusrevision.dk')) return null;
  return value;
}

function parseRow(input: unknown): Row | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null;
  const src = input as Record<string, unknown>;
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(src)) {
    if (FIELDS.has(key)) clean[key] = value;
  }
  if (typeof clean.visit_id !== 'string' || !UUID_RE.test(clean.visit_id)) return null;
  if (typeof clean.event !== 'string' || !EVENTS.has(clean.event)) return null;
  if (typeof clean.device !== 'string' || !DEVICES.has(clean.device)) return null;
  if (present(clean.test) && typeof clean.test !== 'boolean') return null;

  const source = utm(clean.utm_source);
  const medium = utm(clean.utm_medium);
  const campaign = utm(clean.utm_campaign);
  const host = referrer(clean.referrer_host);
  if (source === null || medium === null || campaign === null || host === null) return null;

  let path: string | undefined;
  if (present(clean.path)) {
    if (typeof clean.path !== 'string' || !SITE_PATHS.has(clean.path)) return null;
    path = clean.path;
  }
  let step: string | undefined;
  if (present(clean.step)) {
    if (typeof clean.step !== 'string' || !STEPS.has(clean.step)) return null;
    step = clean.step;
  }
  let flow: string | undefined;
  if (present(clean.flow)) {
    if (typeof clean.flow !== 'string' || !FLOWS.has(clean.flow)) return null;
    flow = clean.flow;
  }
  let stepIndex: number | undefined;
  if (present(clean.step_index)) {
    if (typeof clean.step_index !== 'number' || !Number.isInteger(clean.step_index) || clean.step_index < 0 || clean.step_index > 10) return null;
    stepIndex = clean.step_index;
  }

  if (clean.event === 'page_view') {
    if (!path || step || flow || stepIndex !== undefined) return null;
  } else if (clean.event === 'signup_step') {
    if (!step || !flow || stepIndex === undefined || path) return null;
  } else if (path || step || flow || stepIndex !== undefined) {
    return null;
  }

  const row: Row = { visit_id: clean.visit_id, event: clean.event, device: clean.device, test: clean.test === true };
  if (path) row.path = path;
  if (step) row.step = step;
  if (flow) row.flow = flow;
  if (stepIndex !== undefined) row.step_index = stepIndex;
  if (source) row.utm_source = source;
  if (medium) row.utm_medium = medium;
  if (campaign) row.utm_campaign = campaign;
  if (host) row.referrer_host = host;
  return row;
}

function limited(key: string, visitId: string) {
  const windowStart = Math.floor(Date.now() / 60_000);
  const bucket = limitState.buckets.get(key);
  if (!bucket || bucket.window !== windowStart) limitState.buckets.set(key, { window: windowStart, count: 1 });
  else if (bucket.count >= MAX_PER_MINUTE) return true;
  else bucket.count += 1;
  const seen = limitState.visits.get(visitId) ?? 0;
  if (seen >= MAX_PER_VISIT) return true;
  limitState.visits.set(visitId, seen + 1);
  return false;
}

/**
 * Modtager et anonymt besøg. IP bruges kun til et saltet hash i RAM og skrives aldrig til log eller database.
 * Over grænsen svares 204 uden at gemme, samme status som et gemt besøg.
 */
export async function handleTrack(req: Request, env: TrackEnv, fetchFn: typeof fetch): Promise<Response> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = ALLOWED_ORIGINS.has(origin);
  if (req.method === 'OPTIONS') return empty(allowed ? 204 : 403, allowed ? origin : '');
  if (req.method !== 'POST') return empty(405);
  if (!allowed) return empty(403);

  let text = '';
  try {
    text = await req.text();
  } catch {
    return empty(400, origin);
  }
  if (new TextEncoder().encode(text).length > MAX_BODY) return empty(400, origin);

  let row: Row | null = null;
  try {
    row = parseRow(JSON.parse(text));
  } catch {
    row = null;
  }
  if (!row) return empty(400, origin);

  const forwarded = req.headers.get('x-forwarded-for') ?? '';
  const ip = forwarded.split(',')[0]?.trim() ?? '';
  try {
    const key = await hashClient(ip);
    if (limited(key, row.visit_id)) return empty(204, origin);
  } catch {
    console.error('track-visit failed');
    return empty(204, origin);
  }

  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    console.error('track-visit not configured');
    return empty(204, origin);
  }

  try {
    const base = `${env.SUPABASE_URL.replace(/\/$/, '')}/rest/v1/site_events`;
    const headers: Record<string, string> = {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'return=minimal',
    };
    // A corrected ydelser-flow updates the same visit+step instead of storing both.
    const url = row.event === 'signup_step' ? `${base}?on_conflict=visit_id,step` : base;
    if (row.event === 'signup_step') headers.Prefer = 'resolution=merge-duplicates,return=minimal';
    let response = await fetchFn(url, { method: 'POST', headers, body: JSON.stringify(row) });
    if (!response.ok && row.event === 'signup_step') {
      headers.Prefer = 'return=minimal';
      response = await fetchFn(base, { method: 'POST', headers, body: JSON.stringify(row) });
    }
    if (!response.ok) console.error('track-visit failed', response.status);
  } catch {
    console.error('track-visit failed');
  }
  return empty(204, origin);
}
