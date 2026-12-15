import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export interface Lead {
  source: 'contact_form' | 'signup' | 'annual_accounts' | 'advisory';
  name: string;
  email: string;
  phone?: string;
  company?: string;
  details: Array<[string, string]>;
  trap?: string;
}

let client: SupabaseClient | null = null;

function getClient() {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  client ??= createClient(url, key);
  return client;
}

export const SUBMIT_ERROR =
  'Vi kunne ikke sende det lige nu. Prøv igen om lidt, eller ring på +45 50 29 51 59.';

/**
 * Eneste sted, hvor formularer forlader siden. Alle fire flows bruger den samme
 * tabel (contact_leads) som kontaktformularen brugte før, så notify-new-lead
 * sender en e-mail til revisor@aplusrevision.dk uden nye tjenester eller nøgler.
 */
export async function submitLead(lead: Lead): Promise<void> {
  if (lead.trap) return;
  const supabase = getClient();
  if (!supabase) throw new Error(SUBMIT_ERROR);
  const message = lead.details.map(([k, v]) => `${k}: ${v}`).join('\n');
  const { error } = await supabase.from('contact_leads').insert({
    name: lead.name,
    email: lead.email,
    phone: lead.phone ?? '',
    company: lead.company ?? '',
    message,
    source: lead.source,
    language: 'da',
  });
  if (error) throw new Error(SUBMIT_ERROR);
  (window as unknown as { gtag_report_conversion?: () => void }).gtag_report_conversion?.();
}
