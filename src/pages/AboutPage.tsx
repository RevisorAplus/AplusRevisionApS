import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import { ADVISORY_HOURLY, EX_MOMS, NBSP, kr } from '../lib/pricing';

export function AboutPage() {
  return (
    <>
      <PageHead title="Om A+ Revision" lead="A+ Revision ApS er et lille regnskabsfirma på Lyngbyvej i København. Vi hjælper små virksomheder med bogføring, løn og årsregnskab til en fast månedspris. Du har én fast kontaktperson og kender prisen, før du tilmelder dig." />
      <section className="sec">
        <div className="wrap two">
          <div>
            <h2>Hvem vi er</h2>
            <p>Vi er erfarne regnskabsfolk. Vi bogfører, kører løn, laver årsregnskabet og håndterer din moms.</p>
            <h2 style={{ marginTop: 34 }}>Sådan arbejder vi</h2>
            <ul className="tick">
              <li>Én fast kontaktperson, der kender din virksomhed</li>
              <li>Vi arbejder i Dinero, Billy og <span className="nw">e-conomic</span>, så du kan se tallene i det system, du kender</li>
              <li>Vi skriver, når der er noget, du skal vide</li>
              <li>Fast månedspris efter antal bilag</li>
            </ul>
          </div>
          <div>
            <h2>Det kan du forvente</h2>
            <ul className="tick">
              <li>Bogføring, moms, løn og årsregnskab til den faste månedspris</li>
              <li>Du betaler ikke på forhånd</li>
              <li>Du ser prisen, før du tilmelder dig</li>
              <li>Du hører fra os hver måned</li>
              <li>Rådgivning: {kr(ADVISORY_HOURLY)} pr.{NBSP}time {EX_MOMS}</li>
              <li>Vi overtager fra din nuværende bogholder</li>
            </ul>
            <p style={{ marginTop: 22 }}><Link className="btn" to="/tilmelding">Bliv kunde</Link></p>
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap">
          <h2>Det er vigtigt for os</h2>
          <div className="steps" style={{ gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
            <div className="s"><h3>Klarhed</h3><p>Vi skriver tydeligt og undgår fagsprog. Du skal altid vide, hvad der sker med din økonomi.</p></div>
            <div className="s"><h3>Pålidelighed</h3><p>Du kan regne med os. Vi overholder deadlines og leverer det, vi lover.</p></div>
            <div className="s"><h3>Tilgængelighed</h3><p>Vi er nemme at få fat i. Du har én fast kontaktperson, der kender dig og din virksomhed.</p></div>
          </div>
        </div>
      </section>
    </>
  );
}
