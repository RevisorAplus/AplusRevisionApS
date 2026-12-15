import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import { ADVISORY_HOURLY, EX_MOMS, NBSP, kr } from '../lib/pricing';

export function AdvisoryPage() {
  return (
    <>
      <PageHead title="Rådgivning" lead="Økonomisk rådgivning og sparring fra erfarne regnskabsfolk. Du booker selv en tid online, og vi fakturerer bagefter efter timepris." img="/img/raadgivning-samtale.jpg" alt="To personer sidder ved et bord og gennemgår et dokument sammen." />
      <section className="sec">
        <div className="wrap svc">
          <div>
            <div className="blk"><h2>Det er med</h2><ul className="tick"><li>Økonomisk rådgivning</li><li>Virksomhedsrådgivning</li><li>Sparring om økonomi</li></ul></div>
            <div className="blk"><h2>Sådan foregår det</h2><p>Du booker selv en tid online. Rådgivning koster {kr(ADVISORY_HOURLY)} pr.{NBSP}time {EX_MOMS} og faktureres efterfølgende. Rådgivning er ikke med i den faste månedspris.</p></div>
            <div className="blk"><h2>For virksomheder</h2><p>For virksomheder, der vil have en at tale økonomi med.</p></div>
          </div>
          <div className="side">
            <div className="box">
              <h3 style={{ marginBottom: 6 }}>Book rådgivning</h3>
              <p className="small muted">Videomøde, {kr(ADVISORY_HOURLY)} pr.{NBSP}time {EX_MOMS}.</p>
              <p>Du vælger emne og ønsket tid. Vi bekræfter tiden på mail.</p>
              <p style={{ margin: '14px 0 8px' }}><Link className="btn" to="/raadgivning/book">Book rådgivning</Link></p>
              <p className="small muted" style={{ margin: 0 }}>Du betaler ikke på forhånd. Fakturaen kommer bagefter.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
