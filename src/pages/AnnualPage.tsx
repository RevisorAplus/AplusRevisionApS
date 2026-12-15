import { useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';
import { ANNUAL_ONLY, kr, vatOn, type CompanyType } from '../lib/pricing';

export function AnnualPage() {
  const [type, setType] = useState<CompanyType>('aps');
  const price = ANNUAL_ONLY[type].price;
  const { vat, inclVat } = vatOn(price);
  return (
    <>
      <PageHead title="Årsregnskab" lead="Vi udarbejder dit årsregnskab, klar til indsendelse. Du kan bestille det alene til en fast pris, eller få det med i månedsprisen som bogføringskunde." img="/img/aarsrapport.jpg" alt="Hænder arbejder med regnskabsbilag, lommeregner og mapper på et skrivebord." />
      <section className="sec">
        <div className="wrap svc">
          <div>
            <div className="blk">
              <h2>Fast pris</h2>
              <table><tbody>
                {Object.values(ANNUAL_ONLY).map((a) => <tr key={a.label}><td>{a.label}</td><td className="pr">{kr(a.price)}</td></tr>)}
              </tbody></table>
              <p className="small muted" style={{ marginTop: 8 }}>Priserne er ekskl. moms og gælder pr. årsregnskab.</p>
            </div>
            <div className="blk">
              <h2>Det er med</h2>
              <ul className="tick">
                <li>Gennemgang af bogføring</li><li>Udarbejdelse af årsregnskab</li><li>Dokumentation klar til indsendelse</li><li>Fast pris efter selskabstype</li>
              </ul>
            </div>
            <div className="blk">
              <h2>Sådan bestiller du</h2>
              <p>Du vælger selskabstype, skriver CVR-nummer og accepterer vilkårene. Du betaler ikke nu, og fakturaen kommer bagefter.</p>
              <p>Er du bogføringskunde, er årsregnskabet med i den faste månedspris.</p>
            </div>
          </div>
          <div className="side">
            <div className="box">
              <h3 style={{ marginBottom: 10 }}>Bestil årsregnskab</h3>
              <div className="f">
                <label htmlFor="type">Selskabstype</label>
                <select id="type" className="in" value={type} onChange={(e) => setType(e.target.value as CompanyType)}>
                  {(Object.keys(ANNUAL_ONLY) as CompanyType[]).map((k) => <option key={k} value={k}>{ANNUAL_ONLY[k].label}</option>)}
                </select>
              </div>
              <table><tbody>
                <tr><td>Pris ekskl. moms</td><td className="pr">{kr(price)}</td></tr>
                <tr><td>Moms (25 %)</td><td className="pr">{kr(vat, 2)}</td></tr>
                <tr><td>Pris inkl. moms</td><td className="pr">{kr(inclVat, 2)}</td></tr>
              </tbody></table>
              <p style={{ margin: '18px 0 8px' }}><Link className="btn" to={`/aarsregnskab/bestil?type=${type}`}>Bestil årsregnskab</Link></p>
              <p className="small muted" style={{ margin: 0 }}>Du betaler ikke nu. Fakturaen kommer bagefter.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
