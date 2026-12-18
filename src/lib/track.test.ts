import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  VISIT_STORAGE_KEY, normalizePath, readUtm, referrerHost, resetVisitForTests, trackPageView, trackSignupStep, trackSubmit,
} from './track';

const blobs: Blob[] = [];

beforeEach(() => {
  blobs.length = 0;
  sessionStorage.clear();
  localStorage.clear();
  document.cookie = '';
  resetVisitForTests();
  vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co');
  vi.stubEnv('VITE_LEAD_DRY_RUN', '');
  vi.stubEnv('VITE_LEAD_TEST_MODE', '');
  Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
  window.history.pushState({}, '', '/');
  navigator.sendBeacon = (url: string, data?: BodyInit | null) => {
    expect(url).toBe('https://example.supabase.co/functions/v1/track-visit');
    if (data instanceof Blob) blobs.push(data);
    return true;
  };
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

function readBlob(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

async function sent() {
  return Promise.all(blobs.map(async (blob) => JSON.parse(await readBlob(blob)) as Record<string, unknown>));
}

describe('normalizePath', () => {
  it('strips query, hash and a trailing slash, and hides unknown paths', () => {
    expect(normalizePath('/ydelser/')).toBe('/ydelser');
    expect(normalizePath('/ydelser?utm_source=homey')).toBe('/ydelser');
    expect(normalizePath('/ydelser#pris')).toBe('/ydelser');
    expect(normalizePath('/')).toBe('/');
    expect(normalizePath('')).toBe('/');
    expect(normalizePath('/privatlivspolitik')).toBe('/privatlivspolitik');
    expect(normalizePath('/raadgivning/book/')).toBe('/raadgivning/book');
    expect(normalizePath('/findes-ikke')).toBe('/ukendt');
  });
});

describe('readUtm', () => {
  it('keeps short lowercase campaign fields and drops the rest', () => {
    expect(readUtm('?utm_source=Homey&utm_medium=Email&utm_campaign=foraar-2026')).toEqual({
      utm_source: 'homey',
      utm_medium: 'email',
      utm_campaign: 'foraar-2026',
    });
    expect(readUtm(`utm_source=ok_1&utm_medium=${'a'.repeat(65)}&utm_campaign=bad campaign`)).toEqual({
      utm_source: 'ok_1',
    });
    expect(readUtm('?utm_source=<script>&utm_medium=')).toEqual({});
  });
});

describe('referrerHost', () => {
  it('keeps another hostname and drops our own site, ip addresses and overlong hosts', () => {
    expect(referrerHost('https://www.google.com/search?q=revisor')).toBe('www.google.com');
    expect(referrerHost('https://aplusrevision.dk/priser')).toBeNull();
    expect(referrerHost('https://www.aplusrevision.dk/')).toBeNull();
    expect(referrerHost('https://203.0.113.10/in')).toBeNull();
    expect(referrerHost('')).toBeNull();
    expect(referrerHost(`https://${'a'.repeat(101)}.com/`)).toBeNull();
  });
});

describe('track', () => {
  it('reuses the visit id in the tab and starts a new one when sessionStorage is empty', async () => {
    trackPageView('/priser');
    trackPageView('/priser');
    trackPageView('/ydelser');
    const stored = JSON.parse(sessionStorage.getItem(VISIT_STORAGE_KEY) ?? '{}') as { id: string };
    const bodies = await sent();
    expect(bodies).toHaveLength(2);
    expect(bodies.map((b) => b.path)).toEqual(['/priser', '/ydelser']);
    expect(bodies.every((b) => b.visit_id === stored.id)).toBe(true);
    sessionStorage.clear();
    resetVisitForTests();
    blobs.length = 0;
    trackPageView('/');
    const again = JSON.parse(sessionStorage.getItem(VISIT_STORAGE_KEY) ?? '{}') as { id: string };
    expect(again.id).not.toBe(stored.id);
    expect((await sent())[0].visit_id).toBe(again.id);
  });

  it('keeps the id in memory when sessionStorage throws', async () => {
    vi.spyOn(window.sessionStorage, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    vi.spyOn(window.sessionStorage, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    trackPageView('/priser');
    trackPageView('/kontakt');
    const bodies = await sent();
    expect(bodies).toHaveLength(2);
    expect(bodies[0].visit_id).toBe(bodies[1].visit_id);
    expect(bodies[0].visit_id).toBeTruthy();
  });

  it('sends nothing in dry-run and marks test mode', async () => {
    vi.stubEnv('VITE_LEAD_DRY_RUN', '1');
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    trackPageView('/priser');
    trackPageView('/priser');
    expect(blobs).toHaveLength(0);
    expect(info).toHaveBeenCalledTimes(1);
    vi.stubEnv('VITE_LEAD_DRY_RUN', '');
    vi.stubEnv('VITE_LEAD_TEST_MODE', '1');
    trackPageView('/om-os');
    expect((await sent())[0].test).toBe(true);
  });

  it('sends a signup step once and a submit without form data', async () => {
    window.history.pushState({}, '', '/tilmelding?utm_source=Homey&utm_medium=cpc&utm_campaign=foraar');
    Object.defineProperty(document, 'referrer', { configurable: true, get: () => 'https://www.google.com/search?q=revisor' });
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    trackSignupStep({ step: 'ydelser', stepIndex: 0, flow: 'komplet' });
    trackSignupStep({ step: 'ydelser', stepIndex: 0, flow: 'komplet' });
    trackSignupStep({ step: 'virksomheder', stepIndex: 1, flow: 'komplet' });
    trackSubmit('signup');
    const bodies = await sent();
    expect(bodies.map((b) => b.step ?? b.event)).toEqual(['ydelser', 'virksomheder', 'signup_submit']);
    expect(bodies[0]).toMatchObject({
      utm_source: 'homey', utm_medium: 'cpc', utm_campaign: 'foraar', referrer_host: 'www.google.com', device: 'mobil', step_index: 0,
    });
    expect(JSON.stringify(bodies)).not.toContain('mette@');
    expect(document.cookie).toBe('');
    expect(localStorage.length).toBe(0);
  });

  it('sends a corrected flow for ydelser and keeps later steps', async () => {
    trackSignupStep({ step: 'ydelser', stepIndex: 0, flow: 'komplet' });
    trackSignupStep({ step: 'ydelser', stepIndex: 0, flow: 'aarsregnskab' });
    trackSignupStep({ step: 'virksomheder', stepIndex: 1, flow: 'aarsregnskab' });
    trackSignupStep({ step: 'virksomheder', stepIndex: 1, flow: 'komplet' });
    const bodies = await sent();
    expect(bodies.map((body) => `${body.step}:${body.flow}`)).toEqual([
      'ydelser:komplet',
      'ydelser:aarsregnskab',
      'virksomheder:aarsregnskab',
    ]);
  });

  it('falls back to fetch when beacon cannot send', async () => {
    navigator.sendBeacon = () => false;
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      expect(init?.method).toBe('POST');
      expect(init?.keepalive).toBe(true);
      expect(init?.headers).toMatchObject({ 'Content-Type': 'text/plain' });
      return new Response(null, { status: 204 });
    });
    vi.stubGlobal('fetch', fetchMock);
    trackPageView('/kontakt');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('ignores a failed send', () => {
    navigator.sendBeacon = () => {
      throw new Error('offline');
    };
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    expect(() => trackPageView('/priser')).not.toThrow();
  });
});
