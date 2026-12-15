import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import { ServiceTabs } from '../components/ServiceTabs';
import {
  ADVISORY_HOURLY, ANNUAL_ONLY, COMPANY_TYPES, ECONOMIC_ADDON_PRICE, EX_MOMS, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES,
  MAX_TIER, NBSP, SERVICES, TIERS, kr, num, tierLabel,
} from '../lib/pricing';

export function PricingPage() {
  const half = Math.ceil(TIERS.length / 2);
  const rows = (items: readonly (typeof TIERS)[number][], ghost = false) => (
    <table className="alle"><tbody>
      {items.map((t) => (
        <tr key={t.max}><td>{tierLabel(t.max)}</td><td className="pr">{kr(t.price)}/md.</td></tr>
      ))}
      {ghost && <tr className="ghost" aria-hidden="true"><td>&nbsp;</td><td /></tr>}
    </tbody></table>
  );
  return (
    <>
      <PageHead title="Priser" lead={`Du betaler en fast pris om måneden efter antal bilag. Bogføring, moms, løn til op til ${INCLUDED_EMPLOYEES} ansatte og årsregnskab er med.`} img="/img/haandvaerker-med-tablet.jpg" alt="En håndværker står i sit værksted og kigger på en tablet." />
      <section className="sec alt" id="beregn">
        <div className="wrap">
          <ServiceTabs heading="Ydelser og priser" />
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <h2>Det er med</h2>
          <div className="two">
            <ul className="tick">
              <li>Løbende bogføring og bankafstemning hver måned</li>
              <li>Moms opgjort og indberettet</li>
              <li>Løn til op til {INCLUDED_EMPLOYEES} ansatte (derefter {kr(EXTRA_EMPLOYEE_PRICE)} pr.{NBSP}ansat pr.{NBSP}måned)</li>
            </ul>
            <ul className="tick">
              <li>Årsregnskab ved årets udgang, klar til indsendelse</li>
              <li>Én fast kontaktperson, der kender din virksomhed</li>
              <li>Ingen forudbetaling</li>
            </ul>
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap">
          <h2>Alle trin</h2>
          <p className="muted">Priser pr. måned {EX_MOMS}. Jo flere bilag, jo lavere pris pr. bilag.</p>
          <div className="two">{rows(TIERS.slice(0, half))}{rows(TIERS.slice(half), TIERS.length % 2 === 1)}</div>
          <p style={{ marginTop: 18 }}>Over {num(MAX_TIER)} bilag pr. måned: <Link to="/kontakt">Kontakt os</Link>.</p>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <h2>Vilkår</h2>
          <div className="two">
            <div>
              <h3>Antal bilag</h3><p>Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.</p>
              <h3>Fakturering</h3><p>Du får en faktura den 1. i måneden for den forrige måned, med 8{NBSP}dages betalingsfrist.</p>
              <h3>Flere bilag end valgt</h3><p>Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned. Du skal ikke kontakte os.</p>
            </div>
            <div>
              <h3>Løn</h3><p>Løn til op til {INCLUDED_EMPLOYEES} ansatte er med. Derefter {kr(EXTRA_EMPLOYEE_PRICE)} pr.{NBSP}ansat pr.{NBSP}måned {EX_MOMS}.</p>
              <h3>Skift af trin</h3><p>Du kan skifte antal bilag fra næste måned.</p>
              <h3>Opsigelse</h3><p>Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap two">
          <div>
            <h2>{SERVICES.aarsregnskab.label}</h2>
            <p className="muted">Fast pris uden løbende bogføring. Priserne er {EX_MOMS} og gælder pr.{NBSP}årsregnskab.</p>
            <table><tbody>
              {COMPANY_TYPES.map((k) => <tr key={k}><td>{ANNUAL_ONLY[k].longLabel}</td><td className="pr">{kr(ANNUAL_ONLY[k].price)}</td></tr>)}
            </tbody></table>
            <p style={{ marginTop: 14 }}>Du vælger virksomhedstype, skriver CVR-nummer og accepterer vilkårene. Fakturaen kommer bagefter.</p>
            <p><Link className="btn" to="/tilmelding?ydelse=aarsregnskab">Bestil årsregnskab</Link></p>
          </div>
          <div>
            <h2>Tilvalg og rådgivning</h2>
            <table><tbody>
              <tr><td><strong><span className="nw">e-conomic</span>-bruger</strong><br /><span className="small muted">Kun hvis du ikke har et regnskabsprogram. Vi opretter brugeren, så du ikke selv skal købe den.</span></td><td className="pr">+{kr(ECONOMIC_ADDON_PRICE)}/md.</td></tr>
              <tr><td><strong>Rådgivning</strong><br /><span className="small muted">Du booker selv en tid online. Faktureres efterfølgende.</span></td><td className="pr">{kr(ADVISORY_HOURLY)}/time</td></tr>
            </tbody></table>
            <p className="small muted" style={{ marginTop: 8 }}>Alle priser er {EX_MOMS}.</p>
            <p style={{ marginTop: 12 }}><Link className="btn line" to="/raadgivning/book">Book rådgivning</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
