// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PUBLIC_PATHS } from '../../../src/seo.ts';
import { SITE_PATHS, handleTrack, resetTrackStateForTests } from './track-handler';

const env = { SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'service-role-test' };
const origin = 'https://www.aplusrevision.dk';
const ip = '203.0.113.44';

const visit = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request('https://www.aplusrevision.dk/functions/v1/track-visit', {
    method: 'POST',
    headers: { origin, 'content-type': 'text/plain', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const page = (n = 1, extra: Record<string, unknown> = {}) => ({
  visit_id: visit(n),
  event: 'page_view',
  path: '/priser',
  device: 'computer',
  test: false,
  ...extra,
});

beforeEach(() => resetTrackStateForTests());
afterEach(() => vi.restoreAllMocks());

describe('handleTrack', () => {
  it('rejects the wrong method or origin and answers preflight for the site', async () => {
    const fetchFn = vi.fn();
    expect((await handleTrack(new Request('https://www.aplusrevision.dk/functions/v1/track-visit'), env, fetchFn)).status).toBe(405);
    expect((await handleTrack(post(page(), { origin: 'https://evil.example' }), env, fetchFn)).status).toBe(403);
    const ok = await handleTrack(new Request('https://www.aplusrevision.dk/functions/v1/track-visit', { method: 'OPTIONS', headers: { origin } }), env, fetchFn);
    expect(ok.status).toBe(204);
    expect(ok.headers.get('access-control-allow-origin')).toBe(origin);
    const denied = await handleTrack(new Request('https://www.aplusrevision.dk/functions/v1/track-visit', { method: 'OPTIONS', headers: { origin: 'https://evil.example' } }), env, fetchFn);
    expect(denied.status).toBe(403);
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('rejects an oversized body, an unknown event and an invalid step without details', async () => {
    const fetchFn = vi.fn();
    expect((await handleTrack(post('x'.repeat(3000)), env, fetchFn)).status).toBe(400);
    expect((await handleTrack(post({ ...page(), event: 'click' }), env, fetchFn)).status).toBe(400);
    expect((await handleTrack(post({
      visit_id: visit(2), event: 'signup_step', step: 'velkommen', step_index: 0, flow: 'komplet', device: 'mobil',
    }), env, fetchFn)).status).toBe(400);
    const bad = await handleTrack(post({ ...page(), event: 'nope' }), env, fetchFn);
    expect(await bad.text()).toBe('');
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('drops unknown fields and never writes or logs the ip', async () => {
    const logs: unknown[] = [];
    for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
      vi.spyOn(console, method).mockImplementation((...args) => logs.push(...args));
    }
    const fetchFn = vi.fn(async () => new Response(null, { status: 201 }));
    const res = await handleTrack(post({ ...page(), email: 'mette@fjordlys.example', ip }, { 'x-forwarded-for': `${ip}, 10.0.0.8` }), env, fetchFn);
    expect(res.status).toBe(204);
    expect(fetchFn).toHaveBeenCalledTimes(1);
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://example.supabase.co/rest/v1/site_events');
    const row = JSON.parse(String(init.body));
    expect(row).toEqual({ visit_id: visit(1), event: 'page_view', path: '/priser', device: 'computer', test: false });
    expect(JSON.stringify(row)).not.toContain(ip);
    expect(JSON.stringify(init.headers)).not.toContain(ip);
    expect(JSON.stringify(logs)).not.toContain(ip);
    expect(url).not.toContain(ip);
  });

  it('rejects a path that is not a known page', async () => {
    expect([...SITE_PATHS].sort()).toEqual([...PUBLIC_PATHS, '/ukendt'].sort());
    const fetchFn = vi.fn(async () => new Response(null, { status: 201 }));
    expect((await handleTrack(post({ ...page(), path: '/mette@fjordlys.example' }), env, fetchFn)).status).toBe(400);
    expect((await handleTrack(post({ ...page(), path: '/hemmelig' }), env, fetchFn)).status).toBe(400);
    expect(fetchFn).not.toHaveBeenCalled();
    const res = await handleTrack(post({ ...page(4), path: '/ukendt' }), env, fetchFn);
    expect(res.status).toBe(204);
    const row = JSON.parse(String((fetchFn.mock.calls[0] as [string, RequestInit])[1].body));
    expect(row.path).toBe('/ukendt');
  });

  it('upserts a signup step so a corrected flow replaces the first one', async () => {
    const fetchFn = vi.fn(async () => new Response(null, { status: 201 }));
    const res = await handleTrack(post({
      visit_id: visit(5), event: 'signup_step', step: 'ydelser', step_index: 0, flow: 'aarsregnskab', device: 'computer',
    }), env, fetchFn);
    expect(res.status).toBe(204);
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('on_conflict=visit_id,step');
    expect((init.headers as Record<string, string>).Prefer).toContain('merge-duplicates');
  });

  it('stops after 60 events per minute and 200 events per visit without storing more', async () => {
    const fetchFn = vi.fn(async () => new Response(null, { status: 201 }));
    for (let i = 1; i <= 61; i += 1) {
      const res = await handleTrack(post(page(i), { 'x-forwarded-for': ip }), env, fetchFn);
      expect(res.status).toBe(204);
    }
    expect(fetchFn).toHaveBeenCalledTimes(60);

    resetTrackStateForTests();
    fetchFn.mockClear();
    for (let i = 1; i <= 201; i += 1) {
      await handleTrack(post(page(9), { 'x-forwarded-for': `198.51.100.${i % 200}` }), env, fetchFn);
    }
    expect(fetchFn).toHaveBeenCalledTimes(200);
  });
});
