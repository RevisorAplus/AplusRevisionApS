import { handleList } from '../_shared/list-handler.ts';

declare const Deno: {
  serve: (h: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (k: string) => string | undefined };
};

// Needs verify_jwt = false (see supabase/config.toml): callers authenticate with WEBSITE_LEADS_READ_TOKEN instead.
Deno.serve((req) =>
  handleList(req, {
    WEBSITE_LEADS_READ_TOKEN: Deno.env.get('WEBSITE_LEADS_READ_TOKEN'),
    SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  }, fetch),
);
