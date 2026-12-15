import { Link } from 'react-router-dom';
import { useLanguage } from '../useLanguage';
import { ADVISORY_HOURLY, INCLUDED_EMPLOYEES, dkk, fromPrice } from '../lib/pricing';

export function EnglishPage() {
  const { setLanguage } = useLanguage();
  return (
    <section className="sec">
      <div className="wrap narrow">
        <h1>A+ Revision ApS</h1>
        <p className="lead muted">
          A+ Revision is a small accounting firm on Lyngbyvej in Copenhagen. We do bookkeeping, VAT, payroll and
          annual accounts for a fixed monthly price. We do not offer statutory audit.
        </p>
        <p>
          The price depends on the number of documents (bilag) per month and starts at {dkk(fromPrice())} excl. VAT.
          Payroll for up to {INCLUDED_EMPLOYEES} employees is included. Advice is {dkk(ADVISORY_HOURLY)} per hour excl. VAT.
        </p>
        <p>
          The self-service sign-up, annual accounts order and advisory booking are in Danish. You can also call
          +45 50 29 51 59 or write to revisor@aplusrevision.dk (Monday to Friday, 09:00–16:00).
        </p>
        <p className="row">
          <Link className="btn" to="/tilmelding" onClick={() => setLanguage('da')}>Bliv kunde (Danish)</Link>
          <Link to="/kontakt" onClick={() => setLanguage('da')}>Kontakt (Danish)</Link>
        </p>
        <p className="small muted">This English page is a short summary. It has not been reviewed.</p>
      </div>
    </section>
  );
}
