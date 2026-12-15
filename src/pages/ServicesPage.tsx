import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';

const ROWS: Array<[string, string, string, string]> = [
  ['/bogforing', 'Løbende bogføring', 'Vi bogfører dine bilag hver måned i Dinero, Billy eller e-conomic og afstemmer din bank. Du får også bankafstemning hver måned.', 'Læs om bogføring'],
  ['/moms', 'Moms', 'Vi opgør og indberetter din moms og holder momsfristerne. Rådgivning om momsregler faktureres separat: 495 kr. pr. time ekskl. moms.', 'Læs om moms'],
  ['/loen', 'Løn', 'Du leverer timesedler og oplysninger. Vi kører lønnen, sender lønsedler, indberetter til SKAT (eIndkomst) og laver feriepenge og pension. Op til 5 ansatte er med, derefter 195 kr. pr. ansat pr. måned ekskl. moms.', 'Læs om løn'],
  ['/aarsregnskab', 'Årsregnskab', 'Vi laver årsregnskabet, klar til indsendelse. Er du bogføringskunde, er det med i månedsprisen. Du kan også bestille det alene: enkeltmandsvirksomhed 3.995 kr., ApS 5.995 kr. og holdingselskab 1.995 kr. ekskl. moms.', 'Bestil årsregnskab'],
  ['/raadgivning', 'Rådgivning', 'Økonomisk rådgivning og sparring. Du booker selv en tid online. Rådgivning koster 495 kr. pr. time ekskl. moms og faktureres efterfølgende.', 'Book rådgivning'],
];

export function ServicesPage() {
  return (
    <>
      <PageHead title="Ydelser" lead="Bogføring, moms, løn og årsregnskab er med i den faste månedspris, fra 795 kr. om måneden ekskl. moms efter antal bilag. Rådgivning faktureres separat." />
      <section className="sec">
        <div className="wrap">
          <div className="rows" style={{ marginTop: 0, borderTop: 0 }}>
            {ROWS.map(([to, name, text, link]) => (
              <div className="r" key={to}>
                <h3><Link to={to} style={{ textDecoration: 'none' }}>{name}</Link></h3>
                <div>
                  <p>{text}</p>
                  <p className="small" style={{ margin: 0 }}><Link to={to}>{link}</Link></p>
                </div>
              </div>
            ))}
          </div>
          <div className="box" style={{ marginTop: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>
            <div>
              <h3>Fast pris efter antal bilag</h3>
              <p className="muted" style={{ margin: 0 }}>Fra 795 kr./md. ekskl. moms. Du betaler ikke på forhånd, og du får en faktura bagefter.</p>
            </div>
            <Link className="btn" to="/tilmelding">Bliv kunde</Link>
          </div>
        </div>
      </section>
    </>
  );
}
