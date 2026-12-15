/*
  # Structured signup data on contact_leads

  Adds the full website signup as jsonb (lead_data) and a marker for the customer confirmation mail
  (confirmation_sent_at). Backward compatible with the current site and with notify-new-lead v5.

  Target project: huzszxyawtzaurrfqdff. The repo's older migrations target another project and are left alone.

  lead_data v1 (also typed as SignupLeadData in src/lib/signupPayload.ts). Amounts are numbers in kr. ex VAT.
    {
      "version": 1, "kind": "signup", "test": false,
      "contact":   { "name", "email", "phone" },
      "companies": [
        { "name", "cvr", "form", "address", "zip", "city", "service": "komplet",
          "tier", "employees", "program", "economicAddon", "monthlyExVat" },
        { "name", "cvr", "form", "address", "zip", "city", "service": "aarsregnskab",
          "type", "fiscalYear", "existingCustomer", "oneTimeExVat" }
      ],
      "totals":  { "monthlyExVat", "oneTimeExVat", "monthlyInclVat", "oneTimeInclVat" },
      "terms":   { "accepted", "acceptedAt", "annualBinding6Months" },
      "meeting": { "wish", "wishText" },            -- omitted without komplet
      "source":  { "page": "/tilmelding", "prefill": "komplet:60" }
    }

  Missing Vault secret: the trigger still lets the INSERT through, writes a WARNING to the Postgres log and sends nothing.

  Security:
    - The anon INSERT policy is unchanged. No SELECT policy is added for anon.
    - The anon key used by the trigger is read from Vault (secret name notify_lead_anon_key). No key is stored here.
    - lead_data is not sent in the trigger payload. The edge function reads the row itself with the service role.

  Order of rollout (see docs/lead-mail-opsaetning.md): store the Vault secret, deploy the edge functions,
  then run this migration.

  Rollback (manual):
    -- ALTER TABLE public.contact_leads DROP COLUMN IF EXISTS lead_data;
    -- ALTER TABLE public.contact_leads DROP COLUMN IF EXISTS confirmation_sent_at;
    -- and restore the previous notify_new_lead() body from the project's function history.
*/

ALTER TABLE public.contact_leads ADD COLUMN IF NOT EXISTS lead_data jsonb;
ALTER TABLE public.contact_leads ADD COLUMN IF NOT EXISTS confirmation_sent_at timestamptz;

ALTER TABLE public.contact_leads DROP CONSTRAINT IF EXISTS contact_leads_lead_data_check;
ALTER TABLE public.contact_leads ADD CONSTRAINT contact_leads_lead_data_check CHECK (
  lead_data IS NULL OR (jsonb_typeof(lead_data) = 'object' AND pg_column_size(lead_data) <= 20000)
);

CREATE OR REPLACE FUNCTION public.notify_new_lead()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, net, vault
AS $$
DECLARE
  anon_key text;
BEGIN
  SELECT decrypted_secret INTO anon_key
  FROM vault.decrypted_secrets
  WHERE name = 'notify_lead_anon_key';

  IF anon_key IS NULL OR anon_key = '' THEN
    RAISE WARNING 'notify_new_lead: Vault secret notify_lead_anon_key is missing. The lead is saved, but no notification was sent.';
    RETURN NEW;
  END IF;

  PERFORM net.http_post(
    url := 'https://huzszxyawtzaurrfqdff.supabase.co/functions/v1/notify-new-lead',
    body := jsonb_build_object(
      'id', NEW.id,
      'name', NEW.name,
      'email', NEW.email,
      'phone', NEW.phone,
      'company', NEW.company,
      'message', NEW.message,
      'source', NEW.source,
      'language', NEW.language
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || anon_key
    )
  );

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  RAISE WARNING 'notify_new_lead failed: %', SQLERRM;
  RETURN NEW;
END;
$$;
