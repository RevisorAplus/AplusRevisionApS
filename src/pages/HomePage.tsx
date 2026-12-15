import { Link } from 'react-router-dom';
import { Faq } from '../components/Faq';
import { ADDRESS } from '../components/Layout';

const ROWS: Array<[string, string, string]> = [
  ['/bogforing', 'Løbende bogføring', 'Vi bogfører dine bilag hver måned i Dinero, Billy eller e-conomic og afstemmer din bank.'],
  ['/moms', 'Moms', 'Vi opgør og indberetter din moms.'],
  ['/loen', 'Løn', 'Vi kører din løn og laver lønsedler og indberetning. Op til 5 ansatte er med.'],
  ['/aarsregnskab', 'Årsregnskab', 'Laves ved årets udgang. Du kan også bestille det alene: enkeltmandsvirksomhed 3.995 kr., ApS 5.995 kr. og holdingselskab 1.995 kr. ekskl. moms.'],
  ['/raadgivning', 'Rådgivning', 'Økonomisk rådgivning og sparring. Du booker selv en tid online. 495 kr. pr. time ekskl. moms, faktureret bagefter.'],
];

export function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Bogføring, løn og årsregnskab til en fast pris</h1>
            <p className="lead">
              A+ Revision er et lille regnskabsfirma på Lyngbyvej i København. Du vælger, hvor mange bilag du har om
              måneden, og betaler en fast pris. Den starter ved 795 kr. om måneden ekskl. moms.
            </p>
            <div className="row">
              <Link className="btn" to="/tilmelding">Bliv kunde</Link>
              <Link to="/priser">Se priser</Link>
            </div>
            <p className="note">Du betaler ikke på forhånd. Fakturaen kommer bagefter, og du får én fast kontaktperson.</p>
            <p className="small muted" style={{ margin: 0 }}>Vi laver bogføring og regnskab, ikke lovpligtig revision.</p>
          </div>
          <figure>
            <img src="/img/cafe-hero-groen.jpg" alt="En café-ejer i forklæde står bag disken med en tablet i hænderne." style={{ objectPosition: '50% 35%' }} />
          </figure>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap">
          <h2>Ydelser</h2>
          <p className="muted" style={{ maxWidth: 720, marginBottom: 0 }}>
            Bogføring, moms, løn og årsregnskab er med i den faste månedspris, fra 795 kr. om måneden ekskl. moms.
            Rådgivning er ikke med og faktureres separat.
          </p>
          <div className="rows">
            {ROWS.map(([to, name, text]) => (
              <div className="r" key={to}>
                <h3><Link to={to} style={{ textDecoration: 'none' }}>{name}</Link></h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
          <p style={{ margin: '22px 0 0' }}><Link to="/ydelser">Se alle ydelser</Link></p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Sådan foregår det</h2>
          <div className="steps">
            <div className="s"><div className="n">1</div><h3>Vælg antal bilag</h3><p>Du vælger, hvor mange bilag du har om måneden, og ser prisen.</p></div>
            <div className="s"><div className="n">2</div><h3>Tilmeld dig</h3><p>Du skriver dit CVR-nummer, vælger regnskabsprogram og siger ja til vilkårene.</p></div>
            <div className="s"><div className="n">3</div><h3>Opstartsmøde</h3><p>Du booker en tid. Her møder du din faste kontaktperson, og vi får adgang til dit regnskabsprogram.</p></div>
            <div className="s"><div className="n">4</div><h3>Vi tager over</h3><p>Vi bogfører og laver moms og løn hver måned og årsregnskabet, når året er slut. Du får en faktura den 1. i måneden.</p></div>
          </div>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap two">
          <div>
            <h2>Priser</h2>
            <p>Prisen følger antal bilag. Her er tre af trinene. Jo flere bilag, jo lavere pris pr. bilag.</p>
            <table><tbody>
              <tr><td>Op til 30 bilag</td><td className="pr">795 kr.</td></tr>
              <tr><td>Op til 60 bilag</td><td className="pr">1.495 kr.</td></tr>
              <tr><td>Op til 100 bilag</td><td className="pr">2.495 kr.</td></tr>
            </tbody></table>
            <p className="small muted" style={{ marginTop: 10 }}>Alle priser er ekskl. moms.</p>
            <p style={{ marginTop: 18 }}><Link to="/priser">Se alle priser</Link></p>
          </div>
          <div>
            <h3 style={{ marginTop: 6 }}>Også godt at vide</h3>
            <ul className="plain">
              <li>Uden regnskabsprogram opretter vi en e-conomic-bruger til dig for 100 kr./md. ekskl. moms.</li>
              <li>Rådgivning koster 495 kr. pr. time ekskl. moms og faktureres separat.</li>
              <li>Kun årsregnskab, uden bogføring: enkeltmandsvirksomhed 3.995 kr., ApS 5.995 kr. og holdingselskab 1.995 kr. ekskl. moms.</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Ofte stillede spørgsmål</h2>
          <Faq />
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap two">
          <div>
            <h2>Regnskabsprogrammer</h2>
            <p>Vi arbejder med Dinero, Billy, e-conomic og Salary. Billy, Salary og Ageras er vores samarbejdspartnere.</p>
          </div>
          <div>
            <h2>Kontakt</h2>
            <p style={{ marginBottom: 4 }}>A+ Revision ApS, {ADDRESS}</p>
            <p style={{ marginBottom: 4 }}>Telefon <a href="tel:+4550295159">+45 50 29 51 59</a></p>
            <p style={{ marginBottom: 4 }}><a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a></p>
            <p>Man-Fre 9:00-16:00</p>
            <p style={{ marginTop: 14 }}><Link className="btn" to="/tilmelding">Bliv kunde</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
