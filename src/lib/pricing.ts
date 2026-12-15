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

export const OVER_LIMIT = 'over';
export const INCLUDED_EMPLOYEES = 5;
export const EXTRA_EMPLOYEE_PRICE = 195;
export const ECONOMIC_ADDON_PRICE = 100;
export const ADVISORY_HOURLY = 495;
export const VAT_RATE = 0.25;

export const ANNUAL_ONLY = {
  enkeltmand: { label: 'Enkeltmandsvirksomhed', price: 3995 },
  aps: { label: 'ApS', price: 5995 },
  holding: { label: 'Holdingselskab', price: 1995 },
} as const;
export type CompanyType = keyof typeof ANNUAL_ONLY;

export const PROGRAMS = ['Dinero', 'Billy', 'e-conomic', 'Jeg har intet regnskabsprogram'] as const;
export const NO_PROGRAM = 'Jeg har intet regnskabsprogram';

const fmt = (n: number, decimals: number) =>
  new Intl.NumberFormat('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

export function kr(n: number, decimals = 0) {
  return `${fmt(n, decimals)} kr.`;
}

export function tierLabel(max: number) {
  return `Op til ${fmt(max, 0)} bilag`;
}

export function tierByMax(max: number) {
  return TIERS.find((t) => t.max === max);
}

export function extraEmployees(employees: number) {
  return Math.max(0, employees - INCLUDED_EMPLOYEES);
}

export interface Quote {
  base: number;
  payroll: number;
  economic: number;
  total: number;
  vat: number;
  totalInclVat: number;
}

export function quote(tierMax: number, employees: number, economic: boolean): Quote {
  const base = tierByMax(tierMax)?.price ?? 0;
  const payroll = extraEmployees(employees) * EXTRA_EMPLOYEE_PRICE;
  const addon = economic ? ECONOMIC_ADDON_PRICE : 0;
  const total = base + payroll + addon;
  const vat = Math.round(total * VAT_RATE * 100) / 100;
  return { base, payroll, economic: addon, total, vat, totalInclVat: total + vat };
}

export function vatOn(price: number) {
  const vat = Math.round(price * VAT_RATE * 100) / 100;
  return { vat, inclVat: price + vat };
}
