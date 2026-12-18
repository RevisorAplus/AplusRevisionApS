# Opsætning af anonym besøgsstatistik og samtykke

Trin til ejeren. Intet af dette er kørt af udviklingen. Alt ligger kun i repoet. Supabase-projekt: `huzszxyawtzaurrfqdff`.

Brug kun opdigtede testdata, for eksempel Fjordlys Demo ApS (CVR 91827364) og `mette@fjordlys.example`.

1. **Kør migrationen** `supabase/migrations/20261218090000_site_events.sql` på `huzszxyawtzaurrfqdff`. Den opretter `public.site_events`, slår RLS til uden policies og lægger funktionerne `site_funnel` og `purge_site_events`. Den rører ikke `contact_leads`.
2. **Deploy edge functions** `track-visit` og `site-stats`. Begge skal have `verify_jwt = false` (se `supabase/config.toml`). Genbrug den eksisterende hemmelighed `WEBSITE_LEADS_READ_TOKEN`. `SUPABASE_URL` og `SUPABASE_SERVICE_ROLE_KEY` sættes af platformen. Der skal ikke oprettes en ny nøgle.
3. **Opret et Clarity-projekt** på [clarity.microsoft.com](https://clarity.microsoft.com). Slå masking til på **Strict**. Læg Project ID som GitHub-variabel eller secret `VITE_CLARITY_PROJECT_ID`. Tom værdi er et sikkert no-op: Clarity indlæses ikke.
4. **Merge til main.** GitHub Pages bygger og deployer. `deploy.yml` lægger `VITE_CLARITY_PROJECT_ID` ind i buildet. Supabase-projektet ligger i EU (Irland, eu-west-1). Test bagefter med et almindeligt besøg på `https://www.aplusrevision.dk/?utm_source=test`. Det gemmer en rigtig hændelse. Vil du gennemgå tilmeldingen, uden at den tæller med, skal siden bygges på ny med `VITE_LEAD_TEST_MODE=1`. Det er et flag ved build, ikke noget der kan sættes på den live side. Hent tallene:

```bash
curl -sS -H "Authorization: Bearer $WEBSITE_LEADS_READ_TOKEN" \
  "https://huzszxyawtzaurrfqdff.supabase.co/functions/v1/site-stats?from=2026-12-01&to=2026-12-31&utm_source=test"
```

Datoer i svaret er ISO (`YYYY-MM-DD`). Vis dem som `dd-mm-åååå`.

## Hvis pg_cron ikke blev planlagt

Migrationen opretter jobbet `purge-site-events` kun, når extensionen `pg_cron` findes. Ellers står funktionen klar, og den skal køres mindst en gang om måneden:

```sql
select public.purge_site_events();
```

Den sletter rå hændelser ældre end 13 måneder. Jobbet kører kl. 03:15 UTC, når cron blev installeret.

## Hvad der bliver gemt

Ingen cookies, ingen localStorage til selve statistikken, ingen IP og ingen user agent. Besøgs-id ligger i `sessionStorage` under `aplus_besoeg` og forsvinder, når fanen lukkes. UTM-felter (`utm_source`, `utm_medium`, `utm_campaign`) læses ved første sidevisning og sendes med senere hændelser i samme fane. Global Privacy Control og Do Not Track læses ikke, fordi hændelserne ikke er personoplysninger. Det står i privatlivspolitikken.

`track-visit` tager kun imod trafik fra `https://www.aplusrevision.dk` og `https://aplusrevision.dk`. Et saltet hash af IP-adressen ligger kun i hukommelsen på den enkelte instans (højst 60 hændelser i minuttet og 200 pr. besøgs-id). Hash og IP skrives ikke i databasen og ikke i loggen. Over grænsen svares 204, og der gemmes ingenting.

`VITE_LEAD_DRY_RUN=1` og `VITE_LEAD_TEST_MODE=1` læses, når siden bygges. De kan ikke slås til bagefter på den live side. Dry-run sender ingen hændelser (kun `console.info`). Et build med `VITE_LEAD_TEST_MODE=1` sætter `test=true`, og de rækker tælles ikke med i `site-stats` eller `site_funnel`.

## Samtykke

Google Ads (`AW-18068750519`) indlæses ikke længere fra `index.html`. Både Google Ads og Microsoft Clarity indlæses først, når den besøgende har sagt ja i banneret. Valget ligger i `localStorage` under `aplus_samtykke` og spørges igen efter 12 måneder. Tilbagetrækning stopper Clarity, sletter cookies (`_clck`, `_clsk`, `CLID`, `_gcl_*`) og genindlæser siden.

Privatlivspolitikken på `/privatlivspolitik` er et udkast. Ejeren skal godkende teksten, før den betragtes som endelig. Den er ikke juridisk rådgivning. Supabase-regionen i teksten er EU (Irland, eu-west-1).
