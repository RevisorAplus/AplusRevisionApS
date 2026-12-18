import { handleTrack } from '../_shared/track-handler.ts';

declare const Deno: {
  serve: (h: (req: Request) => Response | Promise<Response>) => void;
  env: { get: (k: string) => string | undefined };
};

// Needs verify_jwt = false (see supabase/config.toml): the browser has no Supabase session.
Deno.serve((req) =>
  handleTrack(req, {
    SUPABASE_URL: Deno.env.get('SUPABASE_URL'),
    SUPABASE_SERVICE_ROLE_KEY: Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'),
  }, fetch),
);
