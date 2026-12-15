import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import { ANNUAL_ONLY, OVER_LIMIT, TIERS, kr, tierLabel } from '../lib/pricing';

export function PricingPage() {
  const [sel, setSel] = useState('60');
  const over = sel === OVER_LIMIT;
  const tier = TIERS.find((t) => String(t.max) === sel);
  const half = Math.ceil(TIERS.length / 2);
  const col = (items: readonly (typeof TIERS)[number][]) => (
    <table><tbody>
      {items.map((t) => (
        <tr key={t.max}><td>{tierLabel(t.max)}</td><td className="pr">{kr(t.price)}/md.</td></tr>
      ))}
    </tbody></table>
  );
  return (
    <>
      <PageHead title="Priser" lead="Du betaler en fast pris om måneden efter antal bilag. Bogføring, moms, løn til op til 5 ansatte og årsregnskab er med." img="/img/haandvaerker-med-tablet.jpg" alt="En håndværker står i sit værksted og kigger på en tablet." />
      <section className="sec" id="beregn">
        <div className="wrap two">
          <div>
            <h2>Beregn din pris</h2>
            <p>Vælg, hvor mange bilag du har om måneden.</p>
            <div className="f" style={{ maxWidth: 360 }}>
              <label htmlFor="sel">Antal bilag pr. måned</label>
              <select id="sel" className="in" value={sel} onChange={(e) => setSel(e.target.value)}>
                {TIERS.map((t) => <option key={t.max} value={t.max}>{tierLabel(t.max)}</option>)}
                <option value={OVER_LIMIT}>Flere end 1.000 bilag</option>
              </select>
            </div>
            <p className="small muted" style={{ maxWidth: 520 }}>Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.</p>
          </div>
          <div className="box">
            <p className="muted small" style={{ marginBottom: 2 }}>Din pris</p>
            {over ? (
              <>
                <div className="price">Kontakt os</div>
                <p className="small muted" style={{ margin: '8px 0 0' }}>Over 1.000 bilag pr. måned aftaler vi prisen sammen med dig.</p>
                <p style={{ margin: '18px 0 8px' }}><Link className="btn" to="/kontakt">Kontakt os</Link></p>
              </>
            ) : (
              <>
                <div className="price" data-testid="pris">{kr(tier!.price)}<span style={{ fontSize: 17, fontWeight: 400, fontFamily: 'inherit' }}> pr. måned ekskl. moms</span></div>
                <p className="small muted" style={{ margin: '8px 0 0' }}>{tierLabel(tier!.max)}. Årsregnskab og løn til op til 5 ansatte er med.</p>
                <p style={{ margin: '18px 0 8px' }}><Link className="btn" to={`/tilmelding?bilag=${tier!.max}`}>Bliv kunde</Link></p>
                <p className="small muted" style={{ margin: 0 }}>Du betaler ikke på forhånd. Fakturaen kommer bagefter.</p>
              </>
            )}
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap">
          <h2>Det er med</h2>
          <div className="two">
            <ul className="tick">
              <li>Løbende bogføring og bankafstemning hver måned</li>
              <li>Moms opgjort og indberettet</li>
              <li>Løn til op til 5 ansatte (derefter 195 kr. pr. ansat pr. måned)</li>
            </ul>
            <ul className="tick">
              <li>Årsregnskab ved årets udgang, klar til indsendelse</li>
              <li>Én fast kontaktperson, der kender din virksomhed</li>
              <li>Ingen forudbetaling</li>
            </ul>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <h2>Alle trin</h2>
          <p className="muted">Priser pr. måned ekskl. moms. Jo flere bilag, jo lavere pris pr. bilag.</p>
          <div className="two">{col(TIERS.slice(0, half))}{col(TIERS.slice(half))}</div>
          <p style={{ marginTop: 18 }}>Over 1.000 bilag pr. måned: <Link to="/kontakt">Kontakt os</Link>.</p>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap">
          <h2>Vilkår</h2>
          <div className="two">
            <div>
              <h3>Antal bilag</h3><p>Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.</p>
              <h3>Fakturering</h3><p>Du får en faktura den 1. i måneden for den forrige måned, med 8 dages betalingsfrist.</p>
              <h3>Flere bilag end valgt</h3><p>Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned. Du skal ikke kontakte os.</p>
            </div>
            <div>
              <h3>Løn</h3><p>Løn til op til 5 ansatte er med. Derefter 195 kr. pr. ansat pr. måned ekskl. moms.</p>
              <h3>Skift af trin</h3><p>Du kan skifte antal bilag fra næste måned.</p>
              <h3>Opsigelse</h3><p>Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.</p>
            </div>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap two">
          <div>
            <h2>Kun årsregnskab</h2>
            <p className="muted">Fast pris uden løbende bogføring. Priserne er ekskl. moms og gælder pr. årsregnskab.</p>
            <table><tbody>
              {Object.values(ANNUAL_ONLY).map((a) => <tr key={a.label}><td>{a.label}</td><td className="pr">{kr(a.price)}</td></tr>)}
            </tbody></table>
            <p style={{ marginTop: 14 }}>Du vælger selskabstype, skriver CVR-nummer og accepterer vilkårene. Fakturaen kommer bagefter.</p>
            <p><Link className="btn" to="/aarsregnskab/bestil">Bestil årsregnskab</Link></p>
          </div>
          <div>
            <h2>Tilvalg og rådgivning</h2>
            <table><tbody>
              <tr><td><strong>e-conomic-bruger</strong><br /><span className="small muted">Kun hvis du ikke har et regnskabsprogram. Vi opretter brugeren, så du ikke selv skal købe den.</span></td><td className="pr">+100 kr./md.</td></tr>
              <tr><td><strong>Rådgivning</strong><br /><span className="small muted">Du booker selv en tid online. Faktureres efterfølgende.</span></td><td className="pr">495 kr./time</td></tr>
            </tbody></table>
            <p className="small muted" style={{ marginTop: 8 }}>Alle priser er ekskl. moms.</p>
            <p style={{ marginTop: 12 }}><Link to="/raadgivning/book">Book rådgivning</Link></p>
          </div>
        </div>
      </section>
    </>
  );
}
