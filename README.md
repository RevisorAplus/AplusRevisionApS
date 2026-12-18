# A+ Revision ApS

Hjemmeside (Vite, React, TypeScript). Bygges til GitHub Pages.

- `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck`
- Priser og regler ligger ét sted: `src/lib/pricing.ts`.
- Alle formularer (tilmelding, bestil årsregnskab, book rådgivning, kontakt) sendes gennem `src/lib/submit.ts`
  til tabellen `contact_leads` i Supabase. `supabase/functions/notify-new-lead` sender e-mail ved ny række.
  Bygget kræver `VITE_SUPABASE_URL` og `VITE_SUPABASE_ANON_KEY` (GitHub Actions secrets) og, for e-mail,
  `RESEND_API_KEY` på Supabase-funktionen.
- Anonym besøgsstatistik uden cookies: `src/lib/track.ts`, `src/components/PageTracker.tsx`,
  `supabase/functions/track-visit` og `supabase/functions/site-stats`. Samtykke, Microsoft Clarity og Google Ads:
  `src/lib/consentConfig.ts`, `src/lib/consent.ts`, `src/lib/clarity.ts`, `src/lib/ads.ts`, `src/components/CookieBanner.tsx`.
  Privatlivspolitik: `src/pages/PrivacyPage.tsx` (`/privatlivspolitik`).
  Driftstrin: `docs/besoegsstatistik-opsaetning.md`. `VITE_CLARITY_PROJECT_ID` er valgfri. Tom værdi indlæser ikke Clarity.
- Gamle adresser (`/services/...`, `/pricing`, osv.) omdirigeres af `src/redirects.ts`, og `vite.config.ts` skriver statiske omdirigeringssider.

## Test uden rigtige mails

- `VITE_LEAD_DRY_RUN=1`: tilmeldinger sendes ikke; payloaden skrives kun til konsollen.
- `VITE_LEAD_TEST_MODE=1`: rækken gemmes med `status='test'` og `lead_data.test=true`. Edge-funktionen sender ingen mail til kunden og sætter `[TEST]` foran den interne mail.
- Edge-hemmeligheden `LEAD_MAIL_DRY_RUN=true` stopper al afsendelse.
- Begge `VITE_`-flag viser et smalt banner "Testtilstand: der sendes ingen tilmelding". Banneret findes ikke i produktionsbygget.
- Brug kun opdigtede data, for eksempel Fjordlys Demo ApS (CVR 91827364) og `mette@fjordlys.example`.

`npm test` kører Vitest. Driftsvejledning til mails og migration: `docs/lead-mail-opsaetning.md`.
Driftsvejledning til besøgsstatistik, Clarity og samtykke: `docs/besoegsstatistik-opsaetning.md`.
