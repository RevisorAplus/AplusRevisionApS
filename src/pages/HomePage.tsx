import { Link } from 'react-router-dom';
import { Faq } from '../components/Faq';
import { ADDRESS } from '../components/Layout';
import { ServiceTabs } from '../components/ServiceTabs';
import { EX_MOMS, NBSP, SERVICES, fromPrice, kr } from '../lib/pricing';

export function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Bogføring, løn og årsregnskab til en fast pris</h1>
            <p className="lead">
              A+ Revision er et lille regnskabsfirma på Lyngbyvej i København. Du vælger, hvor mange bilag du har om
              måneden, og betaler en fast pris. Den starter ved {kr(fromPrice())} om måneden {EX_MOMS}.
            </p>
            <div className="row">
              <Link className="btn" to="/tilmelding">Bliv kunde</Link>
              <Link className="btn line" to="/priser">Se priser</Link>
            </div>
            <p className="note">
              Du betaler ikke på forhånd. Fakturaen kommer bagefter, og du får én fast kontaktperson. Vi laver bogføring og regnskab, ikke lovpligtig revision.
            </p>
          </div>
          <figure>
            <img src="/img/cafe-hero-groen.jpg" alt="En café-ejer i forklæde står bag disken med en tablet i hænderne." style={{ objectPosition: '50% 35%' }} />
          </figure>
        </div>
      </section>

      <section className="sec alt" id="ydelser">
        <div className="wrap">
          <ServiceTabs />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Sådan foregår det</h2>
          <div className="steps">
            <div className="s"><div className="n">1</div><h3>Vælg ydelse</h3><p>Du vælger {SERVICES.komplet.label} med antal bilag, eller {SERVICES.aarsregnskab.label}, og ser prisen.</p></div>
            <div className="s"><div className="n">2</div><h3>Tilmeld dig</h3><p>Du skriver dit CVR-nummer, vælger regnskabsprogram og siger ja til vilkårene. Har du flere virksomheder, tilføjer du dem samme sted.</p></div>
            <div className="s"><div className="n">3</div><h3>Opstartsmøde</h3><p>Du booker en tid. Her møder du din faste kontaktperson, og vi får adgang til dit regnskabsprogram.</p></div>
            <div className="s"><div className="n">4</div><h3>Vi tager over</h3><p>Vi bogfører og laver moms og løn hver måned og årsregnskabet, når året er slut. Du får en faktura den 1. i måneden.</p></div>
          </div>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap">
          <h2>Ofte stillede spørgsmål</h2>
          <Faq />
        </div>
      </section>

      <section className="sec">
        <div className="wrap two">
          <div>
            <h2>Regnskabsprogrammer</h2>
            <p>Vi arbejder med Dinero, Billy, <span className="nw">e-conomic</span> og Salary. Billy, Salary og Ageras er vores samarbejdspartnere.</p>
          </div>
          <div>
            <h2>Kontakt</h2>
            <p style={{ marginBottom: 4 }}>A+ Revision ApS, {ADDRESS}</p>
            <p style={{ marginBottom: 4 }}>Telefon <a href="tel:+4550295159">+45{NBSP}50{NBSP}29{NBSP}51{NBSP}59</a></p>
            <p style={{ marginBottom: 4 }}><a href="mailto:revisor@aplusrevision.dk">revisor@aplusrevision.dk</a></p>
            <p>Man–fre 09:00–16:00</p>
            <p style={{ marginTop: 14 }}><Link className="btn" to="/tilmelding">Bliv kunde</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
