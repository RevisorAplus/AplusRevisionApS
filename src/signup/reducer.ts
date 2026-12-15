import { COMPANY_TYPES, SERVICES, isTier, type CompanyType, type ServiceKey } from '../lib/pricing';
import { MAX_COMPANIES, newCompany, type CompanyState, type SignupState } from './types';

export type Action =
  | { type: 'add' }
  | { type: 'remove'; id: number }
  | { type: 'company'; id: number; patch: Partial<CompanyState> }
  | { type: 'contact'; patch: Partial<SignupState['contact']> }
  | { type: 'accepted'; value: boolean }
  | { type: 'slot'; value: string }
  | { type: 'trap'; value: string };

export function reducer(state: SignupState, a: Action): SignupState {
  switch (a.type) {
    case 'add':
      if (state.companies.length >= MAX_COMPANIES) return state;
      return { ...state, nextId: state.nextId + 1, companies: [...state.companies, newCompany(state.nextId)] };
    case 'remove':
      if (state.companies.length <= 1) return state;
      return { ...state, companies: state.companies.filter((c) => c.id !== a.id) };
    case 'company':
      return { ...state, companies: state.companies.map((c) => (c.id === a.id ? { ...c, ...a.patch } : c)) };
    case 'contact':
      return { ...state, contact: { ...state.contact, ...a.patch } };
    case 'accepted':
      return { ...state, accepted: a.value };
    case 'slot':
      return { ...state, slot: a.value };
    case 'trap':
      return { ...state, trap: a.value };
  }
}

/** Reads ?ydelse, ?bilag and ?type. Unknown or invalid values fall back silently to the defaults. */
export function initialState(params: URLSearchParams): SignupState {
  const service: ServiceKey = params.get('ydelse') === 'aarsregnskab' ? 'aarsregnskab' : 'komplet';
  const bilag = Number(params.get('bilag'));
  const typeParam = params.get('type');
  const type: CompanyType = COMPANY_TYPES.includes(typeParam as CompanyType) ? (typeParam as CompanyType) : 'aps';
  const first = newCompany(1, {
    service,
    tier: /^\d+$/.test(params.get('bilag') ?? '') && isTier(bilag) ? String(bilag) : '60',
    type,
  });
  return { nextId: 2, companies: [first], contact: { name: '', phone: '', email: '' }, accepted: false, slot: '', trap: '' };
}

export const serviceLabel = (s: ServiceKey) => SERVICES[s].label;
