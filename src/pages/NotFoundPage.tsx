import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';

export function NotFoundPage() {
  return (
    <>
      <PageHead title="Siden findes ikke" lead="Adressen findes ikke, eller siden er flyttet." />
      <section className="sec"><div className="wrap"><p><Link to="/">Gå til forsiden</Link> eller se <Link to="/ydelser">ydelser</Link>.</p></div></section>
    </>
  );
}
