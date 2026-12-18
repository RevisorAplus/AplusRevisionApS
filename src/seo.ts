import { ADVISORY_HOURLY, ANNUAL_ONLY, EX_MOMS, EXTRA_EMPLOYEE_PRICE, INCLUDED_EMPLOYEES, SERVICES, annualFromPrice, dkk, fromPrice, kr } from "./lib/pricing";

const SITE = "https://www.aplusrevision.dk";
const FROM = kr(fromPrice());
const A = ANNUAL_ONLY;

export type SeoSide = {
  title: string;
  description: string;
  robots: "index,follow" | "noindex,follow";
};

const da: Record<string, SeoSide> = {
  "/": {
    title: "Bogføring, løn og årsregnskab til fast pris | A+ Revision",
    description:
      `Bogføring, moms, løn og årsregnskab til en fast månedspris efter antal bilag. Fra ${FROM}/md. ${EX_MOMS}. Lyngbyvej, København.`,
    robots: "index,follow",
  },
  "/ydelser": {
    title: "Ydelser: bogføring, moms, løn og årsregnskab | A+ Revision",
    description:
      `${SERVICES.komplet.label} fra ${FROM} pr. måned og ${SERVICES.aarsregnskab.label} fra ${kr(annualFromPrice())} ${EX_MOMS}. Rådgivning koster ${kr(ADVISORY_HOURLY)} pr. time.`,
    robots: "index,follow",
  },
  "/bogforing": {
    title: `Løbende bogføring fra ${FROM} om måneden | A+ Revision`,
    description:
      `Vi bogfører i Dinero, Billy eller e-conomic og afstemmer din bank hver måned. Fast pris efter antal bilag, fra ${FROM} ${EX_MOMS}.`,
    robots: "index,follow",
  },
  "/moms": {
    title: "Moms: opgørelse og indberetning | A+ Revision",
    description: `Vi opgør og indberetter din moms. Det er med i den faste månedspris fra ${FROM} ${EX_MOMS}.`,
    robots: "index,follow",
  },
  "/loen": {
    title: `Løn til op til ${INCLUDED_EMPLOYEES} ansatte i prisen | A+ Revision`,
    description:
      `Lønkørsel, lønsedler og indberetning til eIndkomst. Op til ${INCLUDED_EMPLOYEES} ansatte er med, derefter ${kr(EXTRA_EMPLOYEE_PRICE)} pr. ansat pr. måned ${EX_MOMS}.`,
    robots: "index,follow",
  },
  "/aarsregnskab": {
    title: `${SERVICES.aarsregnskab.label} til fast pris | A+ Revision`,
    description:
      `Årsregnskab alene: enkeltmandsvirksomhed ${kr(A.enkeltmand.price)}, ApS ${kr(A.aps.price)}, holdingselskab ${kr(A.holding.price)} ${EX_MOMS}. Bestil online.`,
    robots: "index,follow",
  },
  "/aarsregnskab/bestil": {
    title: "Bestil årsregnskab | A+ Revision",
    description: "Vælg selskabstype, skriv CVR-nummer og accepter vilkårene. Fakturaen kommer bagefter.",
    robots: "noindex,follow",
  },
  "/raadgivning": {
    title: `Rådgivning: ${kr(ADVISORY_HOURLY)} pr. time | A+ Revision`,
    description: `Økonomisk rådgivning og sparring. Du booker selv en tid online. ${kr(ADVISORY_HOURLY)} pr. time ${EX_MOMS}.`,
    robots: "index,follow",
  },
  "/raadgivning/book": {
    title: "Book rådgivning | A+ Revision",
    description: `Vælg emne og ønskede tider. Rådgivning koster ${kr(ADVISORY_HOURLY)} pr. time ${EX_MOMS}.`,
    robots: "noindex,follow",
  },
  "/priser": {
    title: `Priser: fra ${FROM} om måneden | A+ Revision`,
    description:
      `Fast månedspris efter antal bilag, fra ${FROM} ${EX_MOMS}. Årsregnskab alene fra ${kr(annualFromPrice())} Rådgivning ${kr(ADVISORY_HOURLY)} pr. time.`,
    robots: "index,follow",
  },
  "/skat-frister": {
    title: "SKAT Frister for moms og årsrapport | A+ Revision",
    description: "De vigtigste frister for moms og årsrapport. Vi holder styr på dem, når vi fører din bogføring.",
    robots: "index,follow",
  },
  "/om-os": {
    title: "Om A+ Revision | Regnskabsfirma i København",
    description:
      "A+ Revision ApS er et lille regnskabsfirma på Lyngbyvej i København. Fast månedspris og én fast kontaktperson.",
    robots: "index,follow",
  },
  "/kontakt": {
    title: "Kontakt A+ Revision | +45 50 29 51 59",
    description: "Ring +45 50 29 51 59 eller skriv til revisor@aplusrevision.dk. Man–fre 09:00–16:00.",
    robots: "index,follow",
  },
  "/privatlivspolitik": {
    title: "Privatlivspolitik | A+ Revision",
    description: "Sådan behandler A+ Revision ApS personoplysninger, anonym besøgsstatistik, Microsoft Clarity og Google Ads.",
    robots: "index,follow",
  },
  "/tilmelding": {
    title: "Tilmelding | A+ Revision",
    description: "Vælg antal bilag, tilmeld din virksomhed og book et opstartsmøde.",
    robots: "noindex,follow",
  },
  "/vilkaar-og-betingelser": {
    title: "Vilkår og betingelser | A+ Revision",
    description: "Vilkår og betingelser for A+ Revision ApS.",
    robots: "noindex,follow",
  },
  "/databehandleraftale": {
    title: "Databehandleraftale | A+ Revision",
    description: "Databehandleraftale for A+ Revision ApS.",
    robots: "noindex,follow",
  },
};

const mangler: SeoSide = {
  title: "Siden findes ikke | A+ Revision",
  description: "Siden findes ikke. Se ydelser, priser og kontakt på aplusrevision.dk.",
  robots: "noindex,follow",
};

const en: SeoSide = {
  title: "A+ Revision ApS | Bookkeeping in Copenhagen",
  description: `Professional bookkeeping and annual accounts for small and medium-sized businesses. A fixed price based on your number of vouchers, from ${dkk(fromPrice())} per month excl. VAT.`,
  robots: "index,follow",
};

export const PUBLIC_PATHS = Object.keys(da);

export function seoFor(pathname: string, language: "da" | "en"): SeoSide & { canonical: string } {
  const sti = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname || "/";
  const side = language === "en" ? en : da[sti] ?? mangler;
  const synlig = sti === "/" ? "/" : `${sti}/`;
  return { ...side, canonical: `${SITE}${synlig}` };
}
