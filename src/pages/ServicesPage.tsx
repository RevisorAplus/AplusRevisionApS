import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import {
  ADVISORY_HOURLY, ANNUAL_ONLY, COMPANY_TYPES, EX_MOMS, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, NBSP, SERVICES,
  annualFromPrice, fromPrice, kr,
} from '../lib/pricing';

const lc = (s: string) => (s === 'ApS' ? s : s.toLowerCase());

export function ServicesPage() {
  return (
    <>
      <PageHead title="Ydelser" lead={`Vi har to ydelser: ${SERVICES.komplet.label} til en fast månedspris fra ${kr(fromPrice())} ${EX_MOMS}, og ${SERVICES.aarsregnskab.label} til en fast pris fra ${kr(annualFromPrice())} ${EX_MOMS}.`} />
      <section className="sec">
        <div className="wrap">
          <div className="rows">
            <div className="r">
              <h3><Link to="/bogforing" style={{ textDecoration: 'none' }}>{SERVICES.komplet.label}</Link></h3>
              <div>
                <p>Vi bogfører dine bilag hver måned i Dinero, Billy eller <span className="nw">e-conomic</span> og afstemmer din bank. Moms, løn og årsregnskab er med.</p>
                <ul className="tick">
                  <li>Bogføring og bankafstemning hver måned</li>
                  <li>Moms opgjort og indberettet</li>
                  <li>Løn til op til {INCLUDED_EMPLOYEES} ansatte, derefter {kr(EXTRA_EMPLOYEE_PRICE)} pr.{NBSP}ansat pr.{NBSP}måned {EX_MOMS}</li>
                  <li>Årsregnskab ved årets udgang og én fast kontaktperson</li>
                </ul>
                <p className="small"><Link to="/bogforing">Læs om {SERVICES.komplet.label}</Link></p>
              </div>
            </div>
            <div className="r">
              <h3><Link to="/aarsregnskab" style={{ textDecoration: 'none' }}>{SERVICES.aarsregnskab.label}</Link></h3>
              <div>
                <p>Du kan bestille årsregnskabet alene, uden løbende bogføring. Fast pris {EX_MOMS} pr.{NBSP}årsregnskab: {COMPANY_TYPES.map((k) => `${lc(ANNUAL_ONLY[k].longLabel)} ${kr(ANNUAL_ONLY[k].price)}`).join(', ')}</p>
                <p className="small"><Link to="/aarsregnskab">Se priser og bestil</Link></p>
              </div>
            </div>
            <div className="r">
              <h3><Link to="/raadgivning" style={{ textDecoration: 'none' }}>Rådgivning</Link></h3>
              <div>
                <p>Faktureres særskilt: {kr(ADVISORY_HOURLY)} pr.{NBSP}time {EX_MOMS}. Du booker selv en tid online.</p>
                <p className="small"><Link to="/raadgivning/book">Book rådgivning</Link></p>
              </div>
            </div>
          </div>
          <div className="box" style={{ marginTop: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <h3>Fast pris</h3>
              <p className="muted" style={{ margin: 0 }}>Du betaler ikke på forhånd, og du får en faktura bagefter.</p>
            </div>
            <Link className="btn" to="/tilmelding">Bliv kunde</Link>
          </div>
        </div>
      </section>
    </>
  );
}
