import { loadAds } from './ads';
import { loadClarity, stopClarity } from './clarity';
import { clarityProjectId } from './consentConfig';

export const CONSENT_KEY = 'aplus_samtykke';
const VERSION = 1;

export interface ConsentChoice {
  v: 1;
  statistik: boolean;
  marketing: boolean;
  dato: string;
}

export function todayIso(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Sandt når datoen er 12 måneder gammel eller ældre. */
export function consentExpired(dato: string, today: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dato) || !/^\d{4}-\d{2}-\d{2}$/.test(today)) return true;
  const [y, m, d] = dato.split('-').map(Number);
  const limit = new Date(Date.UTC(y, m - 1, d));
  limit.setUTCMonth(limit.getUTCMonth() + 12);
  const [ty, tm, td] = today.split('-').map(Number);
  return new Date(Date.UTC(ty, tm - 1, td)).getTime() >= limit.getTime();
}

export function readConsent(now = new Date()): ConsentChoice | null {
  try {
    const raw = localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentChoice>;
    if (parsed.v !== VERSION) return null;
    if (typeof parsed.statistik !== 'boolean' || typeof parsed.marketing !== 'boolean') return null;
    if (typeof parsed.dato !== 'string' || consentExpired(parsed.dato, todayIso(now))) return null;
    return { v: 1, statistik: parsed.statistik, marketing: parsed.marketing, dato: parsed.dato };
  } catch {
    return null;
  }
}

export function writeConsent(choice: { statistik: boolean; marketing: boolean }, now = new Date()) {
  const stored: ConsentChoice = {
    v: 1,
    statistik: choice.statistik,
    marketing: choice.marketing,
    dato: todayIso(now),
  };
  localStorage.setItem(CONSENT_KEY, JSON.stringify(stored));
  return stored;
}

function expire(name: string, domain: string) {
  const dom = domain ? `; domain=${domain}` : '';
  document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; max-age=0; path=/${dom}`;
}

/** Sletter Clarity- og Google-cookies på værtsnavnet og på aplusrevision.dk. */
export function clearTrackingCookies(which: { clarity: boolean; ads: boolean }) {
  const names = new Set<string>();
  if (which.clarity) {
    names.add('_clck');
    names.add('_clsk');
    names.add('CLID');
  }
  if (which.ads) {
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0]?.trim() ?? '';
      if (name.startsWith('_gcl_')) names.add(name);
    }
  }
  const host = window.location.hostname;
  const domains = ['', host, 'aplusrevision.dk', '.aplusrevision.dk'];
  for (const name of names) {
    for (const domain of domains) expire(name, domain);
  }
}

export function applyStoredConsent() {
  const current = readConsent();
  if (!current) return;
  if (current.statistik) loadClarity(clarityProjectId());
  if (current.marketing) loadAds();
}

/**
 * Gemmer valget. Fjernes et tidligere ja, stoppes værktøjet, cookies slettes,
 * og kalderen skal genindlæse siden så scriptet er væk.
 */
export function commitConsent(next: { statistik: boolean; marketing: boolean }): { reload: boolean } {
  const prev = readConsent();
  const statistik = next.statistik && clarityProjectId() !== '';
  const marketing = next.marketing;
  const revokedClarity = !!prev?.statistik && !statistik;
  const revokedAds = !!prev?.marketing && !marketing;
  writeConsent({ statistik, marketing });
  if (statistik) loadClarity(clarityProjectId());
  if (marketing) loadAds();
  if (revokedClarity) stopClarity();
  if (revokedClarity || revokedAds) {
    clearTrackingCookies({ clarity: revokedClarity, ads: revokedAds });
    return { reload: true };
  }
  return { reload: false };
}
