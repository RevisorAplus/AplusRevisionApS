import {
  EX_MOMS, NBSP, EXTRA_EMPLOYEE_PRICE, NO_PROGRAM, SERVICES, ANNUAL_ONLY, extraEmployees, kr, quoteSignup, tierLabel, vatOn,
  type CompanyInput, type CompanyType, type ServiceKey,
} from './pricing';
import { hasKomplet, hasAarsregnskab, type CompanyState, type SignupState } from '../signup/types';

export interface LeadCompany {
  name: string; cvr: string; form: string; address: string; zip: string; city: string;
  service: ServiceKey;
  tier?: number; employees?: number; program?: string; economicAddon?: boolean; monthlyExVat?: number;
  type?: CompanyType; fiscalYear?: string; existingCustomer?: boolean; oneTimeExVat?: number;
}

export interface SignupLeadData {
  version: 1;
  kind: 'signup';
  test: boolean;
  contact: { name: string; email: string; phone: string };
  companies: LeadCompany[];
  totals: { monthlyExVat: number; oneTimeExVat: number; monthlyInclVat: number; oneTimeInclVat: number };
  terms: { accepted: boolean; acceptedAt: string; annualBinding6Months: boolean };
  meeting?: { wish: string; wishText: string };
  flags: { honeypot: boolean; tooFast: boolean };
  source: { page: string; prefill: string };
}

export function toInput(c: CompanyState): CompanyInput {
  if (c.service === 'aarsregnskab') return { service: 'aarsregnskab', type: c.type };
  const emp = /^\d{1,3}$/.test(c.employees.trim()) ? Number(c.employees) : 0;
  return { service: 'komplet', tier: c.tier === 'over' ? 'over' : Number(c.tier), employees: emp, economic: c.economic && c.program === NO_PROGRAM };
}

export const quoteFor = (s: Pick<SignupState, 'companies'>) => quoteSignup(s.companies.map(toInput));

export interface BuildOptions {
  now: Date;
  test: boolean;
  prefill: string;
  meeting?: { wish: string; wishText: string };
  flags?: { honeypot: boolean; tooFast: boolean };
}

export function buildLeadData(s: SignupState, o: BuildOptions): SignupLeadData {
  const q = quoteFor(s);
  const companies: LeadCompany[] = s.companies.map((c, i) => {
    const base = {
      name: c.name.trim(), cvr: c.cvr.replace(/\s/g, ''), form: c.form.trim(), address: c.address.trim(),
      zip: c.zip.trim(), city: c.city.trim(), service: c.service,
    };
    if (c.service === 'komplet') {
      return {
        ...base, tier: Number(c.tier), employees: Number(c.employees), program: c.program,
        economicAddon: c.economic && c.program === NO_PROGRAM, monthlyExVat: q.lines[i].monthly,
      };
    }
    return { ...base, type: c.type, fiscalYear: c.fiscal.trim(), existingCustomer: c.existing === 'Ja', oneTimeExVat: q.lines[i].oneTime };
  });
  return {
    version: 1,
    kind: 'signup',
    test: o.test,
    contact: { name: s.contact.name.trim(), email: s.contact.email.trim(), phone: s.contact.phone.trim() },
    companies,
    totals: { monthlyExVat: q.monthlyTotal, oneTimeExVat: q.oneTimeTotal, monthlyInclVat: q.monthlyInclVat, oneTimeInclVat: q.oneTimeInclVat },
    terms: { accepted: s.accepted, acceptedAt: o.now.toISOString(), annualBinding6Months: hasAarsregnskab(s.companies) },
    ...(hasKomplet(s.companies) && o.meeting ? { meeting: o.meeting } : {}),
    flags: o.flags ?? { honeypot: false, tooFast: false },
    source: { page: '/tilmelding', prefill: o.prefill },
  };
}

export function companyLabel(c: LeadCompany) {
  return c.service === 'komplet'
    ? `${SERVICES.komplet.label}, ${tierLabel(c.tier ?? 0).toLowerCase()}`
    : `${SERVICES.aarsregnskab.label}, ${ANNUAL_ONLY[c.type!].shortLabel}`;
}

/** Human-readable lines kept in contact_leads.message so the old mail and list views still work. */
export function buildDetails(d: SignupLeadData): Array<[string, string]> {
  const rows: Array<[string, string]> = [['Type', 'Tilmelding']];
  d.companies.forEach((c, i) => {
    const n = i + 1;
    rows.push([`Virksomhed ${n}`, `${c.name}, CVR ${c.cvr}`]);
    rows.push([`Ydelse ${n}`, companyLabel(c)]);
    if (c.service === 'komplet') {
      rows.push([`Ansatte på løn ${n}`, `${c.employees} (${extraEmployees(c.employees ?? 0)} ekstra × ${kr(EXTRA_EMPLOYEE_PRICE)})`]);
      rows.push([`Regnskabsprogram ${n}`, `${c.program}${c.economicAddon ? ' + e-conomic-bruger' : ''}`]);
      rows.push([`Pris ${n}`, `${kr(c.monthlyExVat ?? 0, 2)} pr.${NBSP}måned ${EX_MOMS}`]);
    } else {
      rows.push([`Regnskabsår ${n}`, c.fiscalYear ?? '']);
      rows.push([`Eksisterende kunde ${n}`, c.existingCustomer ? 'Ja' : 'Nej']);
      rows.push([`Pris ${n}`, `${kr(c.oneTimeExVat ?? 0, 2)} engangsbeløb ${EX_MOMS}`]);
    }
  });
  const t = d.totals;
  rows.push([`I alt pr. måned ${EX_MOMS}`, kr(t.monthlyExVat, 2)]);
  rows.push([`I alt engangsbeløb ${EX_MOMS}`, kr(t.oneTimeExVat, 2)]);
  rows.push(['Vilkår accepteret', d.terms.annualBinding6Months ? 'Ja, inkl. 6 måneders binding efter udarbejdet årsregnskab' : 'Ja']);
  if (d.meeting) rows.push(['Ønsket tid til opstartsmøde', `${d.meeting.wishText} (afventer bekræftelse)`]);
  return rows;
}

export { vatOn };
