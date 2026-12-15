import { Nb } from './Nb';
import {
  ADVISORY_HOURLY, ANNUAL_ONLY, ECONOMIC_ADDON_PRICE, EX_MOMS, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, NBSP, kr,
} from '../lib/pricing';

const A = ANNUAL_ONLY;

const ITEMS: Array<[string, string]> = [
  ['Hvad er med i prisen?', `Bogføring, bankafstemning, momsindberetning, løn til op til ${INCLUDED_EMPLOYEES} ansatte og årsregnskab samt en fast kontaktperson. Prisen afhænger af, hvor mange bilag du har om måneden.`],
  ['Hvad tæller som ét bilag?', 'Købsfakturaer, salgsfakturaer, kvitteringer og kreditnotaer tæller hver som ét bilag. Bankposteringer og lønkørsler tæller ikke.'],
  ['Hvad sker der, hvis jeg har flere bilag end det valgte antal?', 'Har du flere bilag end valgt i en måned, betaler du prisen for næste trin den måned. Du skal ikke kontakte os.'],
  ['Hvordan foregår betalingen?', `Du betaler ikke på forhånd. Du får en faktura den 1. i måneden for den forrige måned, med 8${NBSP}dages betalingsfrist.`],
  ['Gælder prisen uanset antal ansatte på løn?', `Løn til op til ${INCLUDED_EMPLOYEES} ansatte er med. Derefter ${kr(EXTRA_EMPLOYEE_PRICE)} pr.${NBSP}ansat pr.${NBSP}måned ${EX_MOMS}.`],
  ['Kan jeg skifte trin?', 'Ja, du kan skifte antal bilag fra næste måned.'],
  ['Hvordan opsiger jeg aftalen?', 'Ingen binding: Du kan opsige til udgangen af måneden. Når vi har lavet dit årsregnskab, er der 6 måneders binding fra den dag, medmindre du allerede har været kunde i over 6 måneder.'],
  ['Hvilke regnskabsprogrammer arbejder I i?', 'Vi arbejder i Dinero, Billy og e-conomic.'],
  ['Hvad hvis jeg ikke har et regnskabsprogram?', `Vælg «Jeg har intet regnskabsprogram» under tilmeldingen. Så opretter vi en e-conomic-bruger til dig for ${kr(ECONOMIC_ADDON_PRICE)}/md. ${EX_MOMS}, så du ikke selv skal købe den.`],
  ['Kan jeg bestille årsregnskab alene?', `Ja. Fast pris ${EX_MOMS}: enkeltmandsvirksomhed ${kr(A.enkeltmand.price)}, ApS ${kr(A.aps.price)} og holdingselskab ${kr(A.holding.price)} Du bestiller selv online og får en faktura efterfølgende.`],
  ['Hvordan bestiller jeg rådgivning?', `Du booker selv en tid online. Rådgivning koster ${kr(ADVISORY_HOURLY)} pr.${NBSP}time ${EX_MOMS} og faktureres efterfølgende.`],
  ['Kan I overtage fra min nuværende revisor?', 'Ja, vi kan overtage din bogføring og dit regnskab fra din nuværende samarbejdspartner.'],
  ['Tilbyder I revision?', 'Nej, vi er ikke et godkendt revisionsselskab og tilbyder ikke lovpligtig revision eller revisionserklæringer. Vi tilbyder bogførings- og regnskabsydelser.'],
];

export function Faq() {
  return (
    <dl className="faq">
      {ITEMS.map(([q, a]) => (
        <div key={q}>
          <dt className="q">{q}</dt>
          <dd style={{ margin: 0 }}><Nb>{a}</Nb></dd>
        </div>
      ))}
    </dl>
  );
}
