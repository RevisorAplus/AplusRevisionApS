# A+ Revision ApS

Hjemmeside (Vite, React, TypeScript). Bygges til GitHub Pages.

- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`
- Priser og regler ligger ét sted: `src/lib/pricing.ts`.
- Alle formularer (tilmelding, bestil årsregnskab, book rådgivning, kontakt) sendes gennem `src/lib/submit.ts`
  til tabellen `contact_leads` i Supabase. `supabase/functions/notify-new-lead` sender e-mail ved ny række.
  Bygget kræver `VITE_SUPABASE_URL` og `VITE_SUPABASE_ANON_KEY` (GitHub Actions secrets) og, for e-mail,
  `RESEND_API_KEY` på Supabase-funktionen.
- Gamle adresser (`/services/...`, `/pricing`, osv.) omdirigeres af `src/redirects.ts`, og `vite.config.ts` skriver statiske omdirigeringssider.
