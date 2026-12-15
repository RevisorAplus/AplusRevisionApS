const ITEMS: Array<[string, string]> = [
  ['Hvad er med i prisen?', 'Bogføring, bankafstemning, momsindberetning, løn til op til 5 ansatte og årsregnskab samt en fast kontaktperson. Prisen afhænger af, hvor mange bilag du har om måneden.'],
  ['Hvad tæller som ét bilag?', 'Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.'],
  ['Hvad sker der, hvis jeg har flere bilag end det valgte antal?', 'Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned. Du skal ikke kontakte os.'],
  ['Hvordan foregår betalingen?', 'Du betaler ikke på forhånd. Du får en faktura den 1. i måneden for den forrige måned, med 8 dages betalingsfrist.'],
  ['Gælder prisen uanset antal ansatte på løn?', 'Løn til op til 5 ansatte er med. Derefter 195 kr. pr. ansat pr. måned ekskl. moms.'],
  ['Kan jeg skifte trin?', 'Ja, du kan skifte antal bilag fra næste måned.'],
  ['Hvordan opsiger jeg aftalen?', 'Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.'],
  ['Hvilke regnskabsprogrammer arbejder I i?', 'Vi arbejder i Dinero, Billy og e-conomic.'],
  ['Hvad hvis jeg ikke har et regnskabsprogram?', 'Vælg «Jeg har intet regnskabsprogram» under tilmeldingen. Så opretter vi en e-conomic-bruger til dig for 100 kr./md. ekskl. moms, så du ikke selv skal købe den.'],
  ['Kan jeg bestille årsregnskab alene?', 'Ja. Fast pris ekskl. moms: enkeltmandsvirksomhed 3.995 kr., ApS 5.995 kr. og holdingselskab 1.995 kr. Du bestiller selv online og får en faktura efterfølgende.'],
  ['Hvordan bestiller jeg rådgivning?', 'Du booker selv en tid online. Rådgivning koster 495 kr. pr. time ekskl. moms og faktureres efterfølgende.'],
  ['Kan I overtage fra min nuværende revisor?', 'Ja, vi kan overtage din bogføring og dit regnskab fra din nuværende samarbejdspartner.'],
  ['Tilbyder I revision?', 'Nej, vi er ikke et godkendt revisionsselskab og tilbyder ikke lovpligtig revision eller revisionserklæringer. Vi tilbyder bogførings- og regnskabsydelser.'],
];

export function Faq() {
  return (
    <dl className="faq">
      {ITEMS.map(([q, a]) => (
        <div key={q}>
          <dt className="q">{q}</dt>
          <dd style={{ margin: 0 }}>{a}</dd>
        </div>
      ))}
    </dl>
  );
}
