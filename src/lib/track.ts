import { PUBLIC_PATHS } from '../seo';

export const VISIT_STORAGE_KEY = 'aplus_besoeg';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign'] as const;
const UTM_RE = /^[a-z0-9._-]{1,64}$/;
const STEPS = new Set(['ydelser', 'virksomheder', 'program', 'vilkaar', 'moede']);
const FLOWS = new Set(['komplet', 'aarsregnskab', 'blandet']);
const KNOWN = new Set(PUBLIC_PATHS);

export type Utm = Partial<Record<(typeof UTM_KEYS)[number], string>>;

type StoredVisit = {
  id: string;
  utm: Utm;
  paths: string[];
  steps: string[];
  stepFlows: Record<string, string>;
};

let memoryVisit: StoredVisit | null = null;

export function normalizePath(input: string): string {
  const cut = input.split('#')[0].split('?')[0];
  let path = cut.startsWith('/') ? cut : `/${cut}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  if (path === '/' || path === '') return '/';
  return KNOWN.has(path) ? path : '/ukendt';
}

export function readUtm(search: string): Utm {
  const raw = search.startsWith('?') ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const out: Utm = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key);
    if (value === null) continue;
    const normalized = value.trim().toLowerCase();
    if (UTM_RE.test(normalized)) out[key] = normalized;
  }
  return out;
}

/** Kun værtsnavnet, og kun når det er et andet domæne end aplusrevision.dk. */
export function referrerHost(referrer: string): string | null {
  if (!referrer) return null;
  try {
    const host = new URL(referrer).hostname.toLowerCase();
    if (!host || host.length > 100) return null;
    if (host === 'aplusrevision.dk' || host.endsWith('.aplusrevision.dk')) return null;
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host) || host.includes(':')) return null;
    if (!/^[a-z0-9.-]+$/.test(host)) return null;
    return host;
  } catch {
    return null;
  }
}

function uuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function readStored(): StoredVisit | null {
  try {
    const raw = sessionStorage.getItem(VISIT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredVisit;
    if (!parsed || typeof parsed.id !== 'string') return null;
    parsed.paths = Array.isArray(parsed.paths) ? parsed.paths : [];
    parsed.steps = Array.isArray(parsed.steps) ? parsed.steps : [];
    parsed.stepFlows = parsed.stepFlows && typeof parsed.stepFlows === 'object' ? parsed.stepFlows : {};
    parsed.utm = parsed.utm && typeof parsed.utm === 'object' ? parsed.utm : {};
    return parsed;
  } catch {
    return memoryVisit;
  }
}

function writeStored(visit: StoredVisit) {
  try {
    sessionStorage.setItem(VISIT_STORAGE_KEY, JSON.stringify(visit));
  } catch {
    memoryVisit = visit;
  }
}

function ensureVisit(): StoredVisit {
  const existing = readStored();
  if (existing) return existing;
  const created: StoredVisit = {
    id: uuid(),
    utm: readUtm(typeof location !== 'undefined' ? location.search : ''),
    paths: [],
    steps: [],
    stepFlows: {},
  };
  memoryVisit = created;
  writeStored(created);
  return created;
}

function device(): 'mobil' | 'computer' {
  return window.innerWidth < 768 ? 'mobil' : 'computer';
}

function endpoint(): string | null {
  const base = import.meta.env.VITE_SUPABASE_URL?.replace(/\/$/, '');
  if (!base) return null;
  return `${base}/functions/v1/track-visit`;
}

function emit(visit: StoredVisit, fields: Record<string, unknown>) {
  const body: Record<string, unknown> = {
    visit_id: visit.id,
    device: device(),
    test: import.meta.env.VITE_LEAD_TEST_MODE === '1',
    ...fields,
  };
  for (const key of UTM_KEYS) {
    if (visit.utm[key]) body[key] = visit.utm[key];
  }
  const host = referrerHost(typeof document !== 'undefined' ? document.referrer : '');
  if (host) body.referrer_host = host;
  if (import.meta.env.VITE_LEAD_DRY_RUN === '1') {
    console.info('[dry-run] besøg', body);
    return;
  }
  const url = endpoint();
  if (!url) return;
  const payload = JSON.stringify(body);
  try {
    if (typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'text/plain' });
      if (navigator.sendBeacon(url, blob)) return;
    }
  } catch {
    /* beacon må ikke påvirke siden */
  }
  try {
    void fetch(url, {
      method: 'POST',
      body: payload,
      headers: { 'Content-Type': 'text/plain' },
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* statistik må aldrig vælte siden */
  }
}

export function trackPageView(pathname: string) {
  const path = normalizePath(pathname);
  const visit = ensureVisit();
  if (visit.paths.includes(path)) return;
  visit.paths.push(path);
  writeStored(visit);
  emit(visit, { event: 'page_view', path });
}

export function trackSignupStep(input: { step: string; stepIndex: number; flow: string }) {
  if (!STEPS.has(input.step) || !FLOWS.has(input.flow)) return;
  if (!Number.isInteger(input.stepIndex) || input.stepIndex < 0 || input.stepIndex > 10) return;
  const visit = ensureVisit();
  if (visit.stepFlows[input.step] === input.flow) return;
  // Only the first step can change flow, when the visitor switches from komplet to årsregnskab.
  if (visit.stepFlows[input.step] && input.step !== 'ydelser') return;
  if (!visit.stepFlows[input.step] && visit.steps.includes(input.step) && input.step !== 'ydelser') return;
  visit.stepFlows[input.step] = input.flow;
  if (!visit.steps.includes(input.step)) visit.steps.push(input.step);
  writeStored(visit);
  emit(visit, { event: 'signup_step', step: input.step, step_index: input.stepIndex, flow: input.flow });
}

export function trackSubmit(source: 'signup' | 'contact' | 'advisory') {
  const event = source === 'signup' ? 'signup_submit' : source === 'contact' ? 'contact_submit' : 'advisory_submit';
  emit(ensureVisit(), { event });
}

export function resetVisitForTests() {
  memoryVisit = null;
  try {
    sessionStorage.removeItem(VISIT_STORAGE_KEY);
  } catch {
    /* testmiljø uden storage */
  }
}
