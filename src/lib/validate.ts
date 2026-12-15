export type Errors = Record<string, string>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function required(value: string, message: string) {
  return value.trim() ? '' : message;
}

export function checkEmail(value: string) {
  if (!value.trim()) return 'Skriv din e-mailadresse.';
  return EMAIL.test(value.trim()) ? '' : 'E-mailadressen ser ikke rigtig ud. Tjek, at den indeholder @ og et domæne.';
}

export function checkCvr(value: string) {
  const digits = value.replace(/\s/g, '');
  if (!digits) return 'Skriv dit CVR-nummer.';
  return /^\d{8}$/.test(digits) ? '' : 'CVR-nummeret skal være 8 cifre, uden bogstaver.';
}

export function checkPhone(value: string, isRequired: boolean) {
  if (!value.trim()) return isRequired ? 'Skriv dit telefonnummer.' : '';
  const digits = value.replace(/[\s+()-]/g, '');
  return /^\d{8,12}$/.test(digits) ? '' : 'Telefonnummeret ser ikke rigtigt ud. Skriv mindst 8 cifre.';
}

export function checkPostcode(value: string) {
  if (!value.trim()) return 'Skriv postnummer.';
  return /^\d{4}$/.test(value.trim()) ? '' : 'Postnummer skal være 4 cifre.';
}

export function checkEmployees(value: string) {
  if (!value.trim()) return 'Skriv antal ansatte på løn. Skriv 0, hvis I ikke har lønnede ansatte.';
  return /^\d{1,3}$/.test(value.trim()) ? '' : 'Antal ansatte skal være et helt tal mellem 0 og 999.';
}

export function clean(errors: Errors): Errors {
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v));
}

const DATE = '(0[1-9]|[12]\\d|3[01])-(0[1-9]|1[0-2])-\\d{4}';
const FISCAL = new RegExp(`^(\\d{4}|${DATE}\\s*[–-]\\s*${DATE})$`);

export function checkFiscal(value: string) {
  if (!value.trim()) return 'Skriv regnskabsåret, for eksempel 2025 eller 01-07-2025 – 30-06-2026.';
  return FISCAL.test(value.trim()) ? '' : 'Skriv et årstal med 4 cifre (2025) eller en periode som 01-07-2025 – 30-06-2026.';
}
