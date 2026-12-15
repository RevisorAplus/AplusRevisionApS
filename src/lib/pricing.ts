export const NBSP = '\u00a0';
export const EX_MOMS = `ekskl.${NBSP}moms`;

export const TIERS = [
  { max: 30, price: 795 },
  { max: 40, price: 995 },
  { max: 60, price: 1495 },
  { max: 80, price: 1995 },
  { max: 100, price: 2495 },
  { max: 150, price: 3595 },
  { max: 200, price: 4695 },
  { max: 250, price: 5795 },
  { max: 300, price: 6895 },
  { max: 400, price: 8795 },
  { max: 500, price: 10695 },
  { max: 750, price: 15495 },
  { max: 1000, price: 20195 },
] as const;

export const MAX_TIER = 1000;
export const OVER_LIMIT = 'over';
export const FEATURED_TIERS = { small: 30, popular: 60, selector: 100 } as const;
export const INCLUDED_EMPLOYEES = 5;
export const EXTRA_EMPLOYEE_PRICE = 195;
export const ECONOMIC_ADDON_PRICE = 100;
export const ADVISORY_HOURLY = 495;
export const VAT_RATE = 0.25;

export type ServiceKey = 'komplet' | 'aarsregnskab';
export const SERVICES: Record<ServiceKey, { label: string }> = {
  komplet: { label: 'Komplet regnskabspakke' },
  aarsregnskab: { label: 'Årsregnskab' },
};

export const ANNUAL_ONLY = {
  enkeltmand: { price: 3995, shortLabel: 'Enkeltmand', longLabel: 'Enkeltmandsvirksomhed' },
  aps: { price: 5995, shortLabel: 'ApS', longLabel: 'ApS' },
  holding: { price: 1995, shortLabel: 'Holding', longLabel: 'Holdingselskab' },
} as const;
export type CompanyType = keyof typeof ANNUAL_ONLY;
export const COMPANY_TYPES = Object.keys(ANNUAL_ONLY) as CompanyType[];

export const PROGRAMS = ['Dinero', 'Billy', 'e-conomic', 'Jeg har intet regnskabsprogram'] as const;
export const NO_PROGRAM = 'Jeg har intet regnskabsprogram';

const fmt = (n: number, decimals: number) =>
  new Intl.NumberFormat('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

export function kr(n: number, decimals = 0) {
  return `${fmt(n, decimals)}${NBSP}kr.`;
}

export function dkk(n: number) {
  return `DKK ${new Intl.NumberFormat('en-GB').format(n)}`;
}

export function num(n: number) {
  return fmt(n, 0);
}

export function tierLabel(max: number) {
  return `Op til ${fmt(max, 0)} bilag`;
}

export function tierByMax(max: number) {
  return TIERS.find((t) => t.max === max);
}

export function tierPrice(max: number) {
  return tierByMax(max)?.price ?? 0;
}

export function isTier(max: number) {
  return TIERS.some((t) => t.max === max);
}

export function fromPrice() {
  return TIERS[0].price;
}

export function annualFromPrice() {
  return Math.min(...COMPANY_TYPES.map((k) => ANNUAL_ONLY[k].price));
}

export function extraEmployees(employees: number) {
  return Math.max(0, employees - INCLUDED_EMPLOYEES);
}

export function vatOn(price: number) {
  const vat = Math.round(price * VAT_RATE * 100) / 100;
  return { vat, inclVat: Math.round((price + vat) * 100) / 100 };
}

export type CompanyInput =
  | { service: 'komplet'; tier: number | typeof OVER_LIMIT; employees: number; economic: boolean }
  | { service: 'aarsregnskab'; type: CompanyType };

export interface QuoteLine {
  index: number;
  service: ServiceKey;
  monthly: number;
  oneTime: number;
  base: number;
  payroll: number;
  economic: number;
  contactOnly: boolean;
}

export interface SignupQuote {
  lines: QuoteLine[];
  monthlyTotal: number;
  oneTimeTotal: number;
  monthlyVat: number;
  oneTimeVat: number;
  monthlyInclVat: number;
  oneTimeInclVat: number;
  hasContactOnly: boolean;
}

export function quoteLine(c: CompanyInput, index = 0): QuoteLine {
  if (c.service === 'aarsregnskab') {
    const price = ANNUAL_ONLY[c.type]?.price ?? 0;
    return { index, service: c.service, monthly: 0, oneTime: price, base: 0, payroll: 0, economic: 0, contactOnly: false };
  }
  if (c.tier === OVER_LIMIT) {
    return { index, service: c.service, monthly: 0, oneTime: 0, base: 0, payroll: 0, economic: 0, contactOnly: true };
  }
  const base = tierPrice(c.tier);
  const payroll = extraEmployees(c.employees) * EXTRA_EMPLOYEE_PRICE;
  const economic = c.economic ? ECONOMIC_ADDON_PRICE : 0;
  return { index, service: c.service, monthly: base + payroll + economic, oneTime: 0, base, payroll, economic, contactOnly: false };
}

export function quoteSignup(companies: CompanyInput[]): SignupQuote {
  const lines = companies.map((c, i) => quoteLine(c, i));
  const monthlyTotal = lines.reduce((s, l) => s + l.monthly, 0);
  const oneTimeTotal = lines.reduce((s, l) => s + l.oneTime, 0);
  const m = vatOn(monthlyTotal);
  const o = vatOn(oneTimeTotal);
  return {
    lines,
    monthlyTotal,
    oneTimeTotal,
    monthlyVat: m.vat,
    oneTimeVat: o.vat,
    monthlyInclVat: m.inclVat,
    oneTimeInclVat: o.inclVat,
    hasContactOnly: lines.some((l) => l.contactOnly),
  };
}
