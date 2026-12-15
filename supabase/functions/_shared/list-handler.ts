const COLUMNS = 'id,created_at,status,source,name,email,phone,company,language,lead_data';
const CORS_HEADERS = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: CORS_HEADERS });

export interface ListEnv {
  WEBSITE_LEADS_READ_TOKEN?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Read-only list of website signups for the owner's own tools. Guarded by a shared bearer token. */
export async function handleList(req: Request, env: ListEnv, fetchFn: typeof fetch): Promise<Response> {
  if (req.method !== 'GET') return json({ error: 'method not allowed' }, 405);
  if (!env.WEBSITE_LEADS_READ_TOKEN) return json({ error: 'not configured' }, 503);
  const given = /^Bearer (.+)$/.exec(req.headers.get('Authorization') ?? '')?.[1] ?? '';
  if (!safeEqual(given, env.WEBSITE_LEADS_READ_TOKEN)) return json({ error: 'unauthorized' }, 401);
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) return json({ error: 'not configured' }, 503);

  const url = new URL(req.url);
  const limit = Math.min(200, Math.max(1, Math.floor(Number(url.searchParams.get('limit') ?? 100)) || 100));
  const q = [`select=${COLUMNS}`, 'source=in.(signup,annual_accounts)', 'order=created_at.desc', `limit=${limit}`];
  const before = url.searchParams.get('before');
  if (before) {
    const d = new Date(before);
    if (Number.isNaN(d.getTime())) return json({ error: 'invalid before' }, 400);
    q.push(`created_at=lt.${encodeURIComponent(d.toISOString())}`);
  }
  const r = await fetchFn(`${env.SUPABASE_URL}/rest/v1/contact_leads?${q.join('&')}`, {
    headers: { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` },
  });
  if (!r.ok) {
    console.error('list failed', r.status);
    return json({ error: 'upstream error' }, 502);
  }
  return json({ version: 1, items: await r.json() });
}
