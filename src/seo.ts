const SITE = "https://www.aplusrevision.dk";

export type SeoSide = {
  title: string;
  description: string;
  robots: "index,follow" | "noindex,follow";
};

const da: Record<string, SeoSide> = {
  "/": {
    title: "Bogføring, løn og årsregnskab til fast pris | A+ Revision",
    description:
      "Bogføring, moms, løn og årsregnskab til en fast månedspris efter antal bilag. Fra 795 kr./md. ekskl. moms. Lyngbyvej, København.",
    robots: "index,follow",
  },
  "/ydelser": {
    title: "Ydelser: bogføring, moms, løn og årsregnskab | A+ Revision",
    description:
      "Bogføring, moms, løn og årsregnskab er med i den faste månedspris fra 795 kr. ekskl. moms. Rådgivning koster 495 kr. pr. time.",
    robots: "index,follow",
  },
  "/bogforing": {
    title: "Løbende bogføring fra 795 kr. om måneden | A+ Revision",
    description:
      "Vi bogfører i Dinero, Billy eller e-conomic og afstemmer din bank hver måned. Fast pris efter antal bilag, fra 795 kr. ekskl. moms.",
    robots: "index,follow",
  },
  "/moms": {
    title: "Moms: opgørelse og indberetning | A+ Revision",
    description: "Vi opgør og indberetter din moms. Det er med i den faste månedspris fra 795 kr. ekskl. moms.",
    robots: "index,follow",
  },
  "/loen": {
    title: "Løn til op til 5 ansatte i prisen | A+ Revision",
    description:
      "Lønkørsel, lønsedler og indberetning til eIndkomst. Op til 5 ansatte er med, derefter 195 kr. pr. ansat pr. måned ekskl. moms.",
    robots: "index,follow",
  },
  "/aarsregnskab": {
    title: "Årsregnskab til fast pris | A+ Revision",
    description:
      "Årsregnskab alene: enkeltmandsvirksomhed 3.995 kr., ApS 5.995 kr., holdingselskab 1.995 kr. ekskl. moms. Bestil online.",
    robots: "index,follow",
  },
  "/aarsregnskab/bestil": {
    title: "Bestil årsregnskab | A+ Revision",
    description: "Vælg selskabstype, skriv CVR-nummer og accepter vilkårene. Fakturaen kommer bagefter.",
    robots: "noindex,follow",
  },
  "/raadgivning": {
    title: "Rådgivning: 495 kr. pr. time | A+ Revision",
    description: "Økonomisk rådgivning og sparring. Du booker selv en tid online. 495 kr. pr. time ekskl. moms.",
    robots: "index,follow",
  },
  "/raadgivning/book": {
    title: "Book rådgivning | A+ Revision",
    description: "Vælg emne og ønskede tider. Rådgivning koster 495 kr. pr. time ekskl. moms.",
    robots: "noindex,follow",
  },
  "/priser": {
    title: "Priser: fra 795 kr. om måneden | A+ Revision",
    description:
      "Fast månedspris efter antal bilag, fra 795 kr. ekskl. moms. Årsregnskab alene fra 1.995 kr. Rådgivning 495 kr. pr. time.",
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
    description: "Ring +45 50 29 51 59 eller skriv til revisor@aplusrevision.dk. Man-Fre 9:00-16:00.",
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
  description: "A+ Revision is a small accounting firm in Copenhagen. Fixed monthly price from DKK 795 excl. VAT.",
  robots: "index,follow",
};

export const PUBLIC_PATHS = Object.keys(da);

export function seoFor(pathname: string, language: "da" | "en"): SeoSide & { canonical: string } {
  const sti = pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname || "/";
  const side = language === "en" ? en : da[sti] ?? mangler;
  const synlig = sti === "/" ? "/" : `${sti}/`;
  return { ...side, canonical: `${SITE}${synlig}` };
}
