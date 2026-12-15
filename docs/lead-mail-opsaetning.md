# Opsætning af tilmeldingsmails

Trin til ejeren. Intet af dette er kørt af udviklingsarbejdet; alt er kun lagt i repoet. Supabase-projekt: `huzszxyawtzaurrfqdff`.

1. **Gem anon-nøglen som Vault-hemmelighed.** Opret hemmeligheden `notify_lead_anon_key` i projektets Vault. Værdien er projektets anon-nøgle fra API-indstillingerne. Nøglen må aldrig stå i repoet.
2. **Tilføj edge function-hemmeligheder.**
   - `WEBSITE_LEADS_READ_TOKEN`: en lang tilfældig streng. Samme værdi lægges i Clear flows `.env` som `WEBSITE_TILMELDINGER_TOKEN`.
   - `LEAD_MAIL_FROM` (valgfri): afsender, standard er `A+ Revision <tilmelding@aplusrevision.dk>`. Domænet skal være verificeret i Resend.
   - `RESEND_API_KEY` findes allerede. `SUPABASE_URL` og `SUPABASE_SERVICE_ROLE_KEY` sættes af platformen.
   - `LEAD_MAIL_DRY_RUN=true` stopper al afsendelse (til test).
   - `LEAD_MAIL_MAX_PER_HOUR` (standard 20) og `LEAD_MAIL_MAX_PER_DAY` (standard 60): globalt loft for kundebekræftelser på tværs af adresser. Oven i det gælder højst 3 pr. adresse pr. time.
3. **Deploy edge functions** `notify-new-lead` (v6) og `list-website-signups`. v6 er bagudkompatibel med den nuværende trigger. `notify-new-lead` beholder `verify_jwt = true`; kun `list-website-signups` har `verify_jwt = false` (se `supabase/config.toml`).
4. **Kør migrationen** `supabase/migrations/20261216090000_contact_leads_lead_data.sql`. Trin 3 skal ske før trin 4.
5. **Test** med en række i testtilstand: byg hjemmesiden med `VITE_LEAD_TEST_MODE=1`, eller indsæt en række med SQL, hvor `lead_data->>'test' = 'true'`. Forventet: en intern mail fra `tilmelding@aplusrevision.dk` med `[TEST]` i emnet og ingen mail til kunden. Slet testrækken bagefter.
6. **Deploy hjemmesiden** først, når ejeren har godkendt PR 6. Uden trin 4 kan den nye tilmelding ikke gemmes, fordi kolonnen `lead_data` mangler.

Kundeside-mailen (linket til kundesiden) sendes manuelt af A+ Revision.

## Beskyttelse mod misbrug
- Kundebekræftelsen sendes kun, når `lead_data` matcher prislisten præcist (kendte pakker, trin, typer, tilvalg og beløb), og når ingen tekstværdi ligner et link eller en adresse. Ellers sendes kun den interne mail, med en forklaring.
- Hjemmesiden sender `lead_data.flags` (`honeypot`, `tooFast`). Er et af dem sat, sendes ingen kundebekræftelse. En udfyldt honeypot gemmes slet ikke.
- Alle brugerværdier HTML-escapes og længdebegrænses i begge mails.

## Manglende Vault-hemmelighed
Mangler `notify_lead_anon_key`, gemmer triggeren stadig tilmeldingen, skriver en `WARNING` i Postgres-loggen ("Vault secret notify_lead_anon_key is missing") og sender ingen notifikation. Tjek loggen, hvis der ikke kommer mails.
