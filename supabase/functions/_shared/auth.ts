export interface ServiceEnv {
  WEBSITE_LEADS_READ_TOKEN?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
}

/** Constant-time string compare. Length is mixed in so a short secret cannot match early. */
export function safeEqual(a: string, b: string) {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

export function readBearer(req: Request) {
  return /^Bearer (.+)$/.exec(req.headers.get('Authorization') ?? '')?.[1] ?? '';
}
