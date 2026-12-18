// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { FUNNEL, aggregateEvents, copenhagenToday, daysInclusive, handleStats, type EventRow } from './stats-handler';

const env = {
  WEBSITE_LEADS_READ_TOKEN: 'token-test',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-test',
};

const rows: EventRow[] = [
  { visit_id: 'a', event: 'page_view', path: '/priser', created_at: '2024-06-15T10:00:00.000Z', device: 'computer', test: false, utm_source: 'homey', utm_medium: 'cpc', utm_campaign: 'foraar' },
  { visit_id: 'a', event: 'signup_step', step: 'ydelser', created_at: '2024-06-15T10:05:00.000Z', device: 'computer', test: false, utm_source: 'homey', utm_medium: 'cpc', utm_campaign: 'foraar' },
  { visit_id: 'a', event: 'signup_submit', created_at: '2024-06-15T10:20:00.000Z', device: 'computer', test: false, utm_source: 'homey', utm_medium: 'cpc', utm_campaign: 'foraar' },
  { visit_id: 'b', event: 'page_view', path: '/hemmelig', created_at: '2024-06-15T11:00:00.000Z', device: 'mobil', test: true, utm_source: 'homey' },
  { visit_id: 'c', event: 'page_view', path: '/gammel', created_at: '2023-01-01T10:00:00.000Z', device: 'mobil', test: false },
  { visit_id: 'd', event: 'page_view', path: '/', created_at: '2024-06-15T12:00:00.000Z', device: 'mobil', test: false, utm_source: 'anden' },
];

function get(url: string, token = 'token-test') {
  return new Request(url, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
}

describe('handleStats', () => {
  it('rejects a missing or wrong token and a non-GET', async () => {
    const fetchFn = vi.fn();
    expect((await handleStats(get('https://example.test/stats', ''), env, fetchFn)).status).toBe(401);
    expect((await handleStats(get('https://example.test/stats', 'wrong'), env, fetchFn)).status).toBe(401);
    expect((await handleStats(get('https://example.test/stats'), { ...env, WEBSITE_LEADS_READ_TOKEN: undefined }, fetchFn)).status).toBe(503);
    expect((await handleStats(new Request('https://example.test/stats', { method: 'POST', headers: { Authorization: 'Bearer token-test' } }), env, fetchFn)).status).toBe(405);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('rejects an invalid or too long range and defaults to 30 days', async () => {
    const fetchFn = vi.fn(async () => Response.json([]));
    expect((await handleStats(get('https://example.test/stats?from=2024-01-01&to=2025-01-01'), env, fetchFn)).status).toBe(400);
    expect((await handleStats(get('https://example.test/stats?from=2024-02-31&to=2024-03-01'), env, fetchFn)).status).toBe(400);
    expect((await handleStats(get('https://example.test/stats?from=2024-06-02&to=2024-06-01'), env, fetchFn)).status).toBe(400);
    expect((await handleStats(get('https://example.test/stats?utm_source=Bad Source'), env, fetchFn)).status).toBe(400);
    expect(fetchFn).not.toHaveBeenCalled();

    const res = await handleStats(get('https://example.test/stats'), env, fetchFn);
    const body = await res.json() as { from: string; to: string; version: number };
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(body.version).toBe(1);
    expect(body.to).toBe(copenhagenToday());
    expect(daysInclusive(body.from, body.to)).toBe(30);
  });

  it('returns the funnel and leaves test rows out', async () => {
    const fetchFn = vi.fn(async (url: string) => {
      expect(url).toContain('test=eq.false');
      expect(url).toContain('/rest/v1/site_events');
      return Response.json(rows);
    });
    const res = await handleStats(get('https://example.test/stats?from=2024-01-01&to=2024-12-31'), env, fetchFn);
    expect(res.status).toBe(200);
    const body = await res.json() as {
      from: string;
      to: string;
      days: { date: string; visits: number; page_views: number; signup_started: number; signup_submitted: number }[];
      funnel: { step: string; label: string; visits: number }[];
      pages: { path: string; visits: number }[];
      sources: { utm_source: string | null; visits: number; signups: number }[];
      devices: { mobil: number; computer: number };
      flows: { komplet: number; aarsregnskab: number; blandet: number };
    };
    expect(body.from).toBe('2024-01-01');
    expect(body.days).toHaveLength(366);
    const day = body.days.find((d) => d.date === '2024-06-15');
    expect(day).toMatchObject({ visits: 2, page_views: 2, signup_started: 1, signup_submitted: 1 });
    expect(body.funnel.map((step) => step.step)).toEqual(FUNNEL.map((step) => step.step));
    expect(body.funnel.map((step) => step.label)).toEqual([
      'Besøg på siden', 'Ydelser', 'Virksomheder', 'Regnskabsprogram', 'Vilkår', 'Opstartsmøde', 'Tilmelding sendt',
    ]);
    expect(body.funnel.find((step) => step.step === 'forside')?.visits).toBe(2);
    expect(body.funnel.find((step) => step.step === 'ydelser')?.visits).toBe(1);
    expect(body.funnel.find((step) => step.step === 'tilmelding')?.visits).toBe(1);
    expect(body.pages.map((page) => page.path)).toEqual(['/', '/priser']);
    expect(body.pages.some((page) => page.path === '/hemmelig' || page.path === '/gammel')).toBe(false);
    expect(body.devices).toEqual({ mobil: 1, computer: 1 });
    expect(body.sources.find((source) => source.utm_source === 'homey')).toMatchObject({ visits: 1, signups: 1 });
    expect(body.flows).toEqual({ komplet: 0, aarsregnskab: 0, blandet: 0 });
    const direct = aggregateEvents(rows, '2024-01-01', '2024-12-31', 'homey');
    expect(direct.pages.map((page) => page.path)).toEqual(['/priser']);
    expect(direct.devices).toEqual({ mobil: 0, computer: 1 });
  });

  it('counts komplet and aarsregnskab once when the first step was logged as komplet', () => {
    const at = '2024-06-15T10:00:00.000Z';
    const later = '2024-06-15T10:05:00.000Z';
    const both: EventRow[] = [
      { visit_id: 'a', event: 'signup_step', step: 'ydelser', flow: 'komplet', created_at: at, device: 'computer' },
      { visit_id: 'a', event: 'signup_step', step: 'virksomheder', flow: 'komplet', created_at: later, device: 'computer' },
      { visit_id: 'a', event: 'signup_step', step: 'program', flow: 'komplet', created_at: later, device: 'computer' },
      { visit_id: 'a', event: 'signup_step', step: 'vilkaar', flow: 'komplet', created_at: later, device: 'computer' },
      { visit_id: 'a', event: 'signup_step', step: 'moede', flow: 'komplet', created_at: later, device: 'computer' },
      { visit_id: 'a', event: 'signup_submit', created_at: later, device: 'computer' },
      { visit_id: 'b', event: 'signup_step', step: 'ydelser', flow: 'komplet', created_at: at, device: 'computer' },
      { visit_id: 'b', event: 'signup_step', step: 'ydelser', flow: 'aarsregnskab', created_at: later, device: 'computer' },
      { visit_id: 'b', event: 'signup_step', step: 'virksomheder', flow: 'aarsregnskab', created_at: later, device: 'computer' },
      { visit_id: 'b', event: 'signup_step', step: 'vilkaar', flow: 'aarsregnskab', created_at: later, device: 'computer' },
      { visit_id: 'b', event: 'signup_submit', created_at: later, device: 'computer' },
    ];
    const stats = aggregateEvents(both, '2024-06-15', '2024-06-15', null);
    const visits = (step: string) => stats.funnel.find((item) => item.step === step)?.visits;
    expect(visits('ydelser')).toBe(2);
    expect(visits('program')).toBe(1);
    expect(visits('moede')).toBe(1);
    expect(visits('vilkaar')).toBe(2);
    expect(visits('tilmelding')).toBe(2);
    expect(stats.flows).toEqual({ komplet: 1, aarsregnskab: 1, blandet: 0 });
  });
});
