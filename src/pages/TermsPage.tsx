import { PageHead } from '../components/Ui';

function Terms({ title, lead, sections }: { title: string; lead: string; sections: string[] }) {
  return (
    <>
      <PageHead title={title} lead={lead} />
      <section className="sec">
        <div className="wrap narrow">
          <div className="todo" role="note">
            <strong>Teksten mangler.</strong> Ejeren af A+ Revision ApS skal levere den endelige tekst til denne side,
            før den kan bruges i tilmeldingen. Overskrifterne herunder er kun en foreløbig opbygning.
          </div>
          {sections.map((s, i) => (
            <div className="blk" key={s}>
              <h2>{i + 1}. {s}</h2>
              <p className="muted">[Tekst mangler. Leveres af ejeren.]</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

export function VilkaarPage() {
  return <Terms title="Vilkår og betingelser" lead="Vilkår og betingelser for kunder hos A+ Revision ApS." sections={['Parter', 'Ydelser', 'Priser og fakturering', 'Opsigelse og binding', 'Ansvar', 'Persondata', 'Lovvalg og værneting']} />;
}

export function DatabehandlerPage() {
  return <Terms title="Databehandleraftale" lead="Aftale om behandling af persondata mellem kunden og A+ Revision ApS." sections={['Formål og omfang', 'Instruks', 'Sikkerhed', 'Underdatabehandlere', 'Bistand til den dataansvarlige', 'Sletning og tilbagelevering', 'Ikrafttræden og ophør']} />;
}
