import { handleNotify } from '../_shared/notify-handler.ts';

declare const Deno: {
  serve: (h: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (k: string) => string | undefined };
};

// v6. verify_jwt stays enabled for this function: the database trigger sends the project's anon key from Vault.
Deno.serve((req) =>
  handleNotify(req, {
    RESEND_API_KEY: Deno.env.get('RESEND_API_KEY'),
    SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
    LEAD_MAIL_FROM: Deno.env.get('LEAD_MAIL_FROM'),
    LEAD_MAIL_DRY_RUN: Deno.env.get('LEAD_MAIL_DRY_RUN'),
    LEAD_MAIL_MAX_PER_HOUR: Deno.env.get('LEAD_MAIL_MAX_PER_HOUR'),
    LEAD_MAIL_MAX_PER_DAY: Deno.env.get('LEAD_MAIL_MAX_PER_DAY'),
  }, fetch),
);
