import {
  checkCvr, checkEmail, checkEmployees, checkFiscal, checkPhone, checkPostcode, clean, required, type Errors,
} from '../lib/validate';
import { MAX_TIER, NO_PROGRAM, num } from '../lib/pricing';
import { hasKomplet, isOver, type SignupState } from './types';

export type StepKey = 'ydelser' | 'virksomheder' | 'program' | 'vilkaar' | 'moede' | 'velkommen';

export const STEP_LABELS: Record<StepKey, string> = {
  ydelser: 'Ydelser',
  virksomheder: 'Virksomheder',
  program: 'Regnskabsprogram',
  vilkaar: 'Vilkår',
  moede: 'Opstartsmøde',
  velkommen: 'Velkommen',
};

export function stepsFor(state: Pick<SignupState, 'companies'>): StepKey[] {
  const k = hasKomplet(state.companies);
  return ['ydelser', 'virksomheder', ...(k ? (['program'] as StepKey[]) : []), 'vilkaar', ...(k ? (['moede'] as StepKey[]) : []), 'velkommen'];
}

export type FlowKey = 'komplet' | 'aarsregnskab' | 'blandet';

/** komplet når stepsFor har program, blandet når der også er årsregnskab, ellers kun årsregnskab. */
export function flowFor(state: Pick<SignupState, 'companies'>): FlowKey {
  const komplet = stepsFor(state).includes('program');
  const annual = state.companies.some((c) => c.service === 'aarsregnskab');
  if (komplet && annual) return 'blandet';
  if (komplet) return 'komplet';
  return 'aarsregnskab';
}

export function validateStep(step: StepKey, s: SignupState): Errors {
  const e: Errors = {};
  if (step === 'ydelser') {
    s.companies.forEach((c, i) => {
      e[`co-${i}-name`] = required(c.name, 'Skriv virksomhedens navn.');
      if (isOver(c)) e[`co-${i}-tier`] = `Over ${num(MAX_TIER)} bilag aftaler vi prisen sammen med dig. Kontakt os, eller vælg et andet antal.`;
    });
  }
  if (step === 'virksomheder') {
    const seen = new Map<string, number>();
    s.companies.forEach((c, i) => {
      const id = `co-${i}`;
      e[`${id}-cvr`] = checkCvr(c.cvr);
      const digits = c.cvr.replace(/\s/g, '');
      if (!e[`${id}-cvr`] && seen.has(digits)) e[`${id}-cvr`] = 'CVR-nummeret er allerede tilføjet';
      seen.set(digits, i);
      e[`${id}-address`] = required(c.address, 'Skriv virksomhedens adresse.');
      e[`${id}-zip`] = checkPostcode(c.zip);
      e[`${id}-city`] = required(c.city, 'Skriv by.');
      if (c.service === 'komplet') e[`${id}-employees`] = checkEmployees(c.employees);
      else {
        e[`${id}-fiscal`] = checkFiscal(c.fiscal);
        e[`${id}-existing`] = c.existing ? '' : 'Vælg Ja eller Nej.';
      }
    });
    e['contact-name'] = required(s.contact.name, 'Skriv navnet på kontaktpersonen.');
    e['contact-phone'] = checkPhone(s.contact.phone, true);
    e['contact-email'] = checkEmail(s.contact.email);
  }
  if (step === 'program') {
    s.companies.forEach((c, i) => {
      if (c.service === 'komplet' && !c.program) e[`co-${i}-program`] = 'Vælg regnskabsprogram.';
    });
  }
  if (step === 'vilkaar' && !s.accepted) e['accept'] = 'Du skal acceptere vilkårene for at fortsætte.';
  if (step === 'moede' && !s.slot) e['slot'] = 'Vælg en ønsket tid til opstartsmødet.';
  return clean(e);
}

export const economicOffered = (program: string) => program === NO_PROGRAM;
