import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { SignupLeadData } from './signupPayload';

export interface Lead {
  source: 'contact_form' | 'signup' | 'advisory';
  name: string;
  email: string;
  phone?: string;
  company?: string;
  details: Array<[string, string]>;
  leadData?: SignupLeadData;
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

export const isDryRun = () => import.meta.env.VITE_LEAD_DRY_RUN === '1';
export const isTestMode = () => import.meta.env.VITE_LEAD_TEST_MODE === '1';

/**
 * The only place where forms leave the page. All flows insert into contact_leads; the database trigger and the
 * notify-new-lead edge function send the mails. VITE_LEAD_DRY_RUN=1 sends nothing at all.
 */
export async function submitLead(lead: Lead): Promise<void> {
  if (lead.trap) return;
  const message = lead.details.map(([k, v]) => `${k}: ${v}`).join('\n');
  const row = {
    name: lead.name,
    email: lead.email,
    phone: lead.phone ?? '',
    company: lead.company ?? '',
    message,
    source: lead.source,
    language: 'da',
    status: isTestMode() ? 'test' : 'new',
    ...(lead.leadData ? { lead_data: lead.leadData } : {}),
  };
  if (isDryRun()) {
    console.info('[dry-run] lead not sent', row);
    return;
  }
  const supabase = getClient();
  if (!supabase) throw new Error(SUBMIT_ERROR);
  const { error } = await supabase.from('contact_leads').insert(row);
  if (error) throw new Error(SUBMIT_ERROR);
  try {
    window.gtag_report_conversion?.();
  } catch {
    /* Annoncemåling må ikke blokere formularen. Uden marketing-samtykke findes funktionen ikke. */
  }
}
