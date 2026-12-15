# Opsætning af tilmeldingsmails

Trin til ejeren. Intet af dette er kørt af udviklingsarbejdet; alt er kun lagt i repoet. Supabase-projekt: `huzszxyawtzaurrfqdff`.

1. **Gem anon-nøglen som Vault-hemmelighed.** Opret hemmeligheden `notify_lead_anon_key` i projektets Vault. Værdien er projektets anon-nøgle fra API-indstillingerne. Nøglen må aldrig stå i repoet.
2. **Tilføj edge function-hemmeligheder.**
   - `WEBSITE_LEADS_READ_TOKEN`: en lang tilfældig streng. Samme værdi lægges i Clear flows `.env` som `WEBSITE_TILMELDINGER_TOKEN`.
   - `LEAD_MAIL_FROM` (valgfri): afsender, standard er `A+ Revision <tilmelding@aplusrevision.dk>`. Domænet skal være verificeret i Resend.
   - `RESEND_API_KEY` findes allerede. `SUPABASE_URL` og `SUPABASE_SERVICE_ROLE_KEY` sættes af platformen.
   - `LEAD_MAIL_DRY_RUN=true` stopper al afsendelse (til test).
3. **Deploy edge functions** `notify-new-lead` (v6) og `list-website-signups`. v6 er bagudkompatibel med den nuværende trigger. `notify-new-lead` beholder `verify_jwt = true`; kun `list-website-signups` har `verify_jwt = false` (se `supabase/config.toml`).
4. **Kør migrationen** `supabase/migrations/20261216090000_contact_leads_lead_data.sql`. Trin 3 skal ske før trin 4.
5. **Test** med en række i testtilstand: byg hjemmesiden med `VITE_LEAD_TEST_MODE=1`, eller indsæt en række med SQL, hvor `lead_data->>'test' = 'true'`. Forventet: en intern mail fra `tilmelding@aplusrevision.dk` med `[TEST]` i emnet og ingen mail til kunden. Slet testrækken bagefter.
6. **Deploy hjemmesiden** først, når ejeren har godkendt PR 6. Uden trin 4 kan den nye tilmelding ikke gemmes, fordi kolonnen `lead_data` mangler.

Kundeside-mailen (linket til kundesiden) sendes manuelt af A+ Revision.
