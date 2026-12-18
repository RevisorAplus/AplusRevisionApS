// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { handleList } from './list-handler';

const env = {
  WEBSITE_LEADS_READ_TOKEN: 'token-test',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'service-role-test',
};

describe('handleList auth', () => {
  it('keeps the same status codes after safeEqual moved', async () => {
    const fetchFn = vi.fn();
    expect((await handleList(new Request('https://example.test/list', { method: 'POST' }), env, fetchFn)).status).toBe(405);
    expect((await handleList(new Request('https://example.test/list'), { ...env, WEBSITE_LEADS_READ_TOKEN: '' }, fetchFn)).status).toBe(503);
    expect((await handleList(new Request('https://example.test/list', { headers: { Authorization: 'Bearer wrong' } }), env, fetchFn)).status).toBe(401);
    expect(fetchFn).not.toHaveBeenCalled();
  });
});
