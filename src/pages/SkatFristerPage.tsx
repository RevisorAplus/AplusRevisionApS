import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';

export function SkatFristerPage() {
  return (
    <>
      <PageHead title="SKAT Frister" lead="Her er de vigtigste frister for moms og årsrapport. Moms og årsregnskab er med i din månedspris, så du ikke selv skal holde styr på dem." />
      <section className="sec">
        <div className="wrap two">
          <div>
            <h2>Moms</h2>
            <p className="muted">Fristerne gælder både indberetning og betaling.</p>
            <h3 style={{ marginTop: 18 }}>Halvårlig moms</h3>
            <table><tbody>
              <tr><td>1. halvår</td><td className="pr">1. september</td></tr>
              <tr><td>2. halvår</td><td className="pr">1. marts</td></tr>
            </tbody></table>
            <h3 style={{ marginTop: 22 }}>Kvartalsvis moms</h3>
            <table><tbody>
              <tr><td>1. kvartal (jan-mar)</td><td className="pr">1. juni</td></tr>
              <tr><td>2. kvartal (apr-jun)</td><td className="pr">1. september</td></tr>
              <tr><td>3. kvartal (jul-sep)</td><td className="pr">1. december</td></tr>
              <tr><td>4. kvartal (okt-dec)</td><td className="pr">1. marts</td></tr>
            </tbody></table>
            <p className="small muted" style={{ marginTop: 12 }}>Falder en frist på en weekend eller helligdag, flytter den til næste hverdag.</p>
          </div>
          <div>
            <h2>Årsrapport</h2>
            <p className="muted">Frist for indsendelse til Erhvervsstyrelsen.</p>
            <h3 style={{ marginTop: 18 }}>Regnskabsår der slutter 31/12</h3>
            <table><tbody><tr><td>Indsendelsesfrist</td><td className="pr">30. juni</td></tr></tbody></table>
            <h3 style={{ marginTop: 22 }}>Andet regnskabsår</h3>
            <p>Slutter dit regnskabsår på en anden dato, regnes fristen fra din årsafslutning: inden for 6 måneder efter regnskabsårets udløb.</p>
            <p className="small muted">Fristerne kan variere efter virksomhedstype og aftaler med SKAT.</p>
          </div>
        </div>
      </section>
      <section className="sec alt">
        <div className="wrap row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>Moms og årsregnskab</h2>
            <p className="muted" style={{ margin: 0 }}>Vi håndterer din moms og dit årsregnskab, så du ikke behøver tænke på fristerne.</p>
          </div>
          <Link className="btn" to="/tilmelding">Bliv kunde</Link>
        </div>
      </section>
    </>
  );
}
