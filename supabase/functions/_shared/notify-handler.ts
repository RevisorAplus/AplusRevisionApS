import {
  DEFAULT_FROM, INTERNAL_TO, buildCustomerMail, buildInternalMail, isReservedAddress, isSignup, isTestRow, oneLine, validateLeadData,
  type LeadRow,
} from './lead-mail.ts';

export interface NotifyEnv {
  RESEND_API_KEY?: string;
  SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  LEAD_MAIL_FROM?: string;
  LEAD_MAIL_DRY_RUN?: string;
  LEAD_MAIL_MAX_PER_HOUR?: string;
  LEAD_MAIL_MAX_PER_DAY?: string;
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE_MS = 10 * 60 * 1000;
const MAX_PER_HOUR = 3;
const DEFAULT_GLOBAL_HOUR = 20;
const DEFAULT_GLOBAL_DAY = 60;
const limit = (v: string | undefined, d: number) => (v && Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : d);

export async function handleNotify(req: Request, env: NotifyEnv, fetchFn: typeof fetch, now = new Date()): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ success: false, error: 'invalid json' }, 400);
  }

  const dbHeaders = env.SUPABASE_SERVICE_ROLE_KEY
    ? { apikey: env.SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }
    : undefined;
  const canRead = !!(env.SUPABASE_URL && dbHeaders);
  const id = typeof payload.id === 'string' && UUID.test(payload.id) ? payload.id : '';

  let row: LeadRow | null = null;
  if (id && canRead) {
    try {
      const r = await fetchFn(`${env.SUPABASE_URL}/rest/v1/contact_leads?id=eq.${id}&select=*`, { headers: dbHeaders });
      if (r.ok) row = ((await r.json()) as LeadRow[])[0] ?? null;
    } catch (e) {
      console.error('row fetch failed', (e as Error).message);
    }
  }

  const fromRow = row !== null;
  if (row) {
    const age = now.getTime() - new Date(row.created_at ?? 0).getTime();
    if (row.confirmation_sent_at || !(age <= MAX_AGE_MS)) return json({ success: false, error: 'stale lead' }, 410);
  } else {
    row = {
      name: String(payload.name ?? ''), email: String(payload.email ?? ''), phone: String(payload.phone ?? ''),
      company: String(payload.company ?? ''), message: String(payload.message ?? ''), source: String(payload.source ?? ''),
      language: String(payload.language ?? ''),
    };
  }

  if (!env.RESEND_API_KEY) {
    console.warn('RESEND_API_KEY missing: no mail sent');
    return json({ success: true, note: 'no mail provider configured' });
  }

  const from = env.LEAD_MAIL_FROM || DEFAULT_FROM;
  const test = isTestRow(row);
  const dry = env.LEAD_MAIL_DRY_RUN === 'true';

  let customerSkip = '';
  const notes: string[] = [];
  const skip = (reason: string, note?: string) => {
    customerSkip = reason;
    if (note) notes.push(note);
  };
  const eligible = fromRow && isSignup(row);
  if (!eligible) skip('not a signup');
  else if (test) skip('test');
  else if (dry) skip('dry run');
  else if (row.confirmation_sent_at) skip('already sent');
  else if (isReservedAddress(row.email ?? '')) skip('reserved address');
  else if (row.lead_data?.flags?.honeypot || row.lead_data?.flags?.tooFast) skip('bot suspicion', 'Bekræftelse ikke sendt: formularen så ud til at være udfyldt af en robot');
  else {
    const invalid = validateLeadData(row.lead_data, row.email ?? '');
    if (invalid) skip('invalid data', `Bekræftelse ikke sendt: tilmeldingsdata kunne ikke valideres (${invalid})`);
  }
  if (!customerSkip && canRead) {
    const hourAgo = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    try {
      const r = await fetchFn(`${env.SUPABASE_URL}/rest/v1/contact_leads?email=eq.${encodeURIComponent(row.email ?? '')}&created_at=gte.${encodeURIComponent(hourAgo)}&select=id&limit=20`, { headers: dbHeaders });
      const n = r.ok ? ((await r.json()) as unknown[]).length : 0;
      if (n > MAX_PER_HOUR) skip('too many', 'Bekræftelse ikke sendt: for mange tilmeldinger fra samme adresse');
    } catch (e) {
      console.error('rate check failed', (e as Error).message);
    }
    if (!customerSkip) {
      try {
        const r = await fetchFn(`${env.SUPABASE_URL}/rest/v1/contact_leads?confirmation_sent_at=gte.${encodeURIComponent(dayAgo)}&select=confirmation_sent_at&limit=500`, { headers: dbHeaders });
        const sent = r.ok ? ((await r.json()) as Array<{ confirmation_sent_at: string }>) : [];
        const lastHour = sent.filter((x) => x.confirmation_sent_at >= hourAgo).length;
        if (lastHour >= limit(env.LEAD_MAIL_MAX_PER_HOUR, DEFAULT_GLOBAL_HOUR) || sent.length >= limit(env.LEAD_MAIL_MAX_PER_DAY, DEFAULT_GLOBAL_DAY)) {
          skip('global cap', 'Bekræftelse ikke sendt: loftet for antal bekræftelser pr. time eller døgn er nået');
        }
      } catch (e) {
        console.error('global cap check failed', (e as Error).message);
      }
    }
  }

  const internal = buildInternalMail(row, { test, notes });

  if (dry) {
    console.log('dry run:', JSON.stringify({ subject: internal.subject, recipientDomain: INTERNAL_TO.split('@')[1] }));
    return json({ success: true, dryRun: true });
  }

  const send = (to: string, mail: { subject: string; text: string; html: string }, replyTo: string) =>
    fetchFn('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], reply_to: replyTo, subject: mail.subject, text: mail.text, html: mail.html }),
    });

  try {
    const r = await send(INTERNAL_TO, internal, oneLine(row.email, 254) || INTERNAL_TO);
    if (!r.ok) {
      console.error('internal mail failed', r.status, (await r.text()).slice(0, 300));
      return json({ success: false, error: 'internal mail failed' }, 500);
    }
  } catch (e) {
    console.error('internal mail error', (e as Error).message);
    return json({ success: false, error: 'internal mail failed' }, 500);
  }

  let customerSent = false;
  if (!customerSkip) {
    try {
      const r = await send(oneLine(row.email, 254), buildCustomerMail(row), INTERNAL_TO);
      if (r.ok) {
        customerSent = true;
        await fetchFn(`${env.SUPABASE_URL}/rest/v1/contact_leads?id=eq.${id}`, {
          method: 'PATCH',
          headers: { ...dbHeaders, 'Content-Type': 'application/json' },
          body: JSON.stringify({ confirmation_sent_at: now.toISOString() }),
        });
      } else console.error('customer mail failed', r.status, (await r.text()).slice(0, 300));
    } catch (e) {
      console.error('customer mail error', (e as Error).message);
    }
  }
  return json({ success: true, customerMail: customerSent });
}
