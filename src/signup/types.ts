import { OVER_LIMIT, type CompanyType, type ServiceKey } from '../lib/pricing';

export interface CompanyState {
  id: number;
  name: string;
  service: ServiceKey;
  tier: string;
  type: CompanyType;
  cvr: string;
  form: string;
  address: string;
  zip: string;
  city: string;
  employees: string;
  program: string;
  economic: boolean;
  fiscal: string;
  existing: '' | 'Ja' | 'Nej';
}

export interface SignupState {
  nextId: number;
  companies: CompanyState[];
  contact: { name: string; phone: string; email: string };
  accepted: boolean;
  slot: string;
  trap: string;
}

export const MAX_COMPANIES = 5;

export function newCompany(id: number, patch: Partial<CompanyState> = {}): CompanyState {
  return {
    id, name: '', service: 'komplet', tier: '60', type: 'aps', cvr: '', form: '', address: '', zip: '', city: '',
    employees: '', program: '', economic: false, fiscal: '', existing: '', ...patch,
  };
}

export const isOver = (c: CompanyState) => c.service === 'komplet' && c.tier === OVER_LIMIT;
export const hasKomplet = (cs: CompanyState[]) => cs.some((c) => c.service === 'komplet');
export const hasAarsregnskab = (cs: CompanyState[]) => cs.some((c) => c.service === 'aarsregnskab');
