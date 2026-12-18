import { PageHead } from '../components/Ui';
import { formatDate } from '../lib/dates';

const UPDATED = new Date(2026, 11, 18);

export function PrivacyPage() {
  return (
    <>
      <PageHead
        title="Privatlivspolitik"
        lead="Sådan behandler A+ Revision ApS personoplysninger, anonym besøgsstatistik og cookies på aplusrevision.dk."
      />
      <section className="sec">
        <div className="wrap narrow">
          <p className="muted">Senest opdateret: {formatDate(UPDATED)}</p>

          <div className="blk">
            <h2>Dataansvarlig</h2>
            <p>
              A+ Revision ApS, CVR 46292170, Lyngbyvej 83A, 2100 København Ø, er dataansvarlig for behandlingen af personoplysninger på aplusrevision.dk.
            </p>
            <p>
              E-mail: <a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a>. Telefon: <a href="tel:+4550295159">+45 50 29 51 59</a>.
            </p>
          </div>

          <div className="blk">
            <h2>Tilmelding og kontaktformularer</h2>
            <p>Når du tilmelder dig, skriver til os eller booker rådgivning, behandler vi de oplysninger, du selv skriver i formularen.</p>
            <p>
              Tilmelding: virksomhedens navn, CVR-nummer, adresse, postnummer, by, valgt ydelse, antal bilag eller virksomhedstype, antal ansatte, regnskabsprogram, regnskabsår, om du allerede er kunde, samt kontaktpersonens navn, telefon og e-mail. Ved løbende bogføring gemmer vi også dit ønske om tid til opstartsmøde og at du har accepteret vilkårene.
            </p>
            <p>Kontaktformular: navn, e-mail, telefon og besked.</p>
            <p>Booking af rådgivning: emne, kort beskrivelse, navn, virksomhed, telefon, e-mail og ønskede tidspunkter.</p>
            <p>
              Formålet er at oprette dig som kunde eller at svare på din henvendelse. Retsgrundlaget er databeskyttelsesforordningens artikel 6, stk. 1, litra b, når oplysningerne bruges til at indgå eller opfylde en aftale, og litra f, når vi har en legitim interesse i at besvare en henvendelse.
            </p>
            <p>
              Oplysningerne gemmes i Supabase i EU (Irland, eu-west-1). Mails sendes via Resend.
            </p>
          </div>

          <div className="blk">
            <h2>Anonym besøgsstatistik</h2>
            <p>
              Vi tæller besøg på siden uden cookies og uden at gemme personoplysninger. Der gemmes ikke IP-adresse, ikke user agent og ikke indhold fra formularer.
            </p>
            <p>
              Hvert faneblad får et tilfældigt besøgs-id, som kun ligger i sessionStorage og forsvinder, når fanen lukkes. Vi gemmer sidens sti, hvilket trin i tilmeldingen der blev vist, om en formular blev sendt, enhedstypen (mobil eller computer) og kampagnekoder fra adressen (utm_source, utm_medium og utm_campaign), når de er med i linket. Kommer du fra et andet website, gemmer vi kun værtsnavnet, for eksempel google.com.
            </p>
            <p>
              Vi læser ikke signalerne Global Privacy Control eller Do Not Track for denne statistik. Statistikken er ikke personhenførbar, og signalerne ændrer derfor ikke optællingen. Microsoft Clarity og Google Ads kører kun, hvis du giver samtykke.
            </p>
            <p>Rå hændelser slettes efter 13 måneder.</p>
          </div>

          <div className="blk">
            <h2>Cookies og samtykke</h2>
            <p>
              Nødvendige funktioner får siden til at virke, herunder dit valg om cookies. Valget gemmes lokalt i browseren under navnet aplus_samtykke. Det er ikke en cookie. Vi sætter ikke selv cookies.
            </p>
            <p>
              Statistik (Microsoft Clarity) og marketing (Google Ads) bruges kun, når du har sagt ja. Du kan afvise eller tilpasse valget i banneret og ændre det senere under Cookieindstillinger nederst på siden. Vi spørger igen efter 12 måneder, eller hvis samtykketeksten ændrer version.
            </p>
            <p>Trækker du et samtykke tilbage, stopper vi det pågældende værktøj, sletter dets cookies og genindlæser siden.</p>
          </div>

          <div className="blk">
            <h2>Microsoft Clarity</h2>
            <p>
              Med samtykke til statistik indlæser vi Microsoft Clarity fra Microsoft Corporation og Microsoft Ireland Operations Limited. Clarity bruges til at forstå, hvordan siden bliver brugt, ud fra klik, rul og musebevægelser. Felter i formularer er maskeret, så indtastninger ikke optages.
            </p>
            <p>Clarity sætter cookies: _clck (1 år), _clsk (1 dag) og i nogle tilfælde CLID.</p>
            <p>
              Microsofts privatlivserklæring: <a href="https://privacy.microsoft.com/da-dk/privacystatement" rel="noopener noreferrer">privacy.microsoft.com</a>.
            </p>
            <p>Oplysninger kan blive overført til USA under EU-US Data Privacy Framework.</p>
          </div>

          <div className="blk">
            <h2>Google Ads</h2>
            <p>
              Med samtykke til marketing indlæser vi Google Ads (Google Ireland Limited og Google LLC) for at måle, om et annonceklik fører til en tilmelding eller en henvendelse. Der sættes cookies, hvis navn begynder med _gcl_.
            </p>
            <p>
              Googles politik: <a href="https://policies.google.com/privacy" rel="noopener noreferrer">policies.google.com/privacy</a>.
            </p>
            <p>Oplysninger kan blive overført til USA under EU-US Data Privacy Framework.</p>
          </div>

          <div className="blk">
            <h2>Opbevaring og sletning</h2>
            <p>
              Henvendelser fra formularer opbevares, så længe de er nødvendige for at oprette kundeforholdet, svare dig og opfylde bogføringsloven. Anonym besøgsstatistik slettes efter 13 måneder. Samtykket gemmes i din browser i op til 12 måneder. Clarity-cookien _clck udløber efter 1 år, og _clsk udløber efter 1 dag. Google Ads-cookies følger Googles udløb for konverteringsmåling.
            </p>
          </div>

          <div className="blk">
            <h2>Modtagere og databehandlere</h2>
            <p>
              Supabase opbevarer formularer og den anonyme statistik. Resend sender e-mails. Microsoft driver Clarity. Google driver Google Ads. GitHub Pages viser selve hjemmesiden og modtager ikke indholdet af formularerne.
            </p>
          </div>

          <div className="blk">
            <h2>Overførsel uden for EU</h2>
            <p>
              Clarity og Google Ads kan overføre oplysninger til USA under EU-US Data Privacy Framework, og kun når du har givet samtykke. Formularer og den anonyme statistik gemmes i Supabase i EU (Irland, eu-west-1).
            </p>
          </div>

          <div className="blk">
            <h2>Dine rettigheder</h2>
            <p>
              Du har ret til indsigt, berigtigelse, sletning, begrænsning, indsigelse og dataportabilitet. Du kan trække samtykke til cookies tilbage via Cookieindstillinger. Tilbagetrækningen påvirker ikke lovligheden af behandlingen frem til det tidspunkt. Skriv til revisor@aplusrevision.dk, hvis du vil bruge dine rettigheder.
            </p>
          </div>

          <div className="blk">
            <h2>Klage til Datatilsynet</h2>
            <p>
              Du kan klage til Datatilsynet, Carl Jacobsens Vej 35, 2500 Valby, <a href="mailto:dt@datatilsynet.dk">dt@datatilsynet.dk</a>, <a href="https://www.datatilsynet.dk" rel="noopener noreferrer">www.datatilsynet.dk</a>.
            </p>
          </div>

          <div className="blk">
            <h2>Ændringer</h2>
            <p>Vi opdaterer denne tekst, når behandlingen ændres. Datoen øverst viser, hvornår teksten senest er ændret.</p>
          </div>
        </div>
      </section>
    </>
  );
}
