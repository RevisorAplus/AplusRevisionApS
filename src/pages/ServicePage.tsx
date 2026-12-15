import { Link } from 'react-router-dom';
import { PageHead } from '../components/Ui';

interface Props {
  title: string;
  lead: string;
  img: string;
  alt: string;
  included: string[];
  how: Array<string | JSX.Element>;
  forWhom: string;
}

export function ServicePage({ title, lead, img, alt, included, how, forWhom }: Props) {
  return (
    <>
      <PageHead title={title} lead={lead} img={img} alt={alt} />
      <section className="sec">
        <div className="wrap svc">
          <div>
            <div className="blk">
              <h2>Det er med</h2>
              <ul className="tick">{included.map((i) => <li key={i}>{i}</li>)}</ul>
            </div>
            <div className="blk">
              <h2>Sådan foregår det</h2>
              {how.map((p, i) => <p key={i}>{p}</p>)}
            </div>
            <div className="blk">
              <h2>For virksomheder</h2>
              <p>{forWhom}</p>
            </div>
          </div>
          <div className="side">
            <div className="box">
              <p className="muted small" style={{ marginBottom: 2 }}>Fra</p>
              <div className="price">795 kr.<span style={{ fontSize: 17, fontWeight: 400, fontFamily: 'inherit' }}> pr. måned ekskl. moms</span></div>
              <div style={{ margin: '16px 0 6px' }}>
                <table><tbody>
                  <tr><td>Op til 30 bilag</td><td className="pr">795 kr.</td></tr>
                  <tr><td>Op til 60 bilag</td><td className="pr">1.495 kr.</td></tr>
                  <tr><td>Op til 100 bilag</td><td className="pr">2.495 kr.</td></tr>
                </tbody></table>
              </div>
              <p className="small muted">Jo flere bilag, jo lavere pris pr. bilag.</p>
              <p style={{ margin: '18px 0 10px' }}><Link className="btn" to="/tilmelding">Bliv kunde</Link></p>
              <p className="small muted" style={{ margin: 0 }}>Du betaler ikke på forhånd. Fakturaen kommer bagefter.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function BogforingPage() {
  return (
    <ServicePage
      title="Løbende bogføring"
      lead="Vi bogfører dine bilag hver måned i Dinero, Billy eller e-conomic og afstemmer din bank. Bogføringen er med i den faste månedspris."
      img="/img/kvitteringer.jpg"
      alt="Hænder gennemgår kvitteringer ved et skrivebord med lommeregner."
      included={['Månedlig bogføring', 'Bankafstemning', 'Momsopgørelse og -indberetning', 'Løn til op til 5 ansatte', 'Årsregnskab', 'Én fast kontaktperson']}
      how={[
        'Du tilmelder dig online og møder din kontaktperson til opstartsmødet. Derefter bogfører vi dine bilag hver måned.',
        'Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.',
      ]}
      forWhom="For virksomheder, der vil have løbende hjælp med regnskabet. Prisen afhænger af antal bilag om måneden."
    />
  );
}

export function MomsPage() {
  return (
    <ServicePage
      title="Moms"
      lead="Vi opgør og indberetter din moms. Momsopgørelse og -indberetning er med i den faste månedspris."
      img="/img/regnskabsdokumenter.jpg"
      alt="En person gennemgår regnskabsdokumenter ved et skrivebord."
      included={['Momsopgørelse', 'Momsindberetning', 'Overholdelse af momsfrister']}
      how={[
        'Momsarbejdet håndteres sammen med din bogføring. Rådgivning om momsregler faktureres separat: 495 kr. pr. time ekskl. moms.',
        <Link key="f" to="/skat-frister">Se fristerne for moms</Link>,
      ]}
      forWhom="For virksomheder, der har brug for hjælp med momsadministration."
    />
  );
}

export function LoenPage() {
  return (
    <ServicePage
      title="Løn"
      lead="Vi håndterer din lønadministration. Løn til op til 5 ansatte er med i den faste månedspris."
      img="/img/cafe-personale.jpg"
      alt="To medarbejdere i forklæde står bag disken i en café."
      included={['Op til 5 ansatte er med i prisen', 'Månedlig lønkørsel', 'Lønsedler til medarbejdere', 'Indberetning til SKAT (eIndkomst)', 'Feriepenge og ferieregnskab', 'Pensionsindberetning']}
      how={['Du leverer timesedler og oplysninger. Vi kører lønnen og sender lønsedler til dine medarbejdere. Derefter koster hver ansat 195 kr. pr. måned ekskl. moms.']}
      forWhom="For virksomheder med ansatte, der vil have styr på lønnen."
    />
  );
}
