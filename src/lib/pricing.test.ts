import { describe, expect, it } from 'vitest';
import {
  ADVISORY_HOURLY, ANNUAL_ONLY, ECONOMIC_ADDON_PRICE, EXTRA_EMPLOYEE_PRICE, EX_MOMS, INCLUDED_EMPLOYEES, TIERS, annualFromPrice,
  fromPrice, kr, quoteSignup, vatOn,
} from './pricing';

describe('pricing', () => {
  it('has the 13 tiers with strictly increasing prices', () => {
    expect(TIERS.map((t) => t.price)).toEqual([795, 995, 1495, 1995, 2495, 3595, 4695, 5795, 6895, 8795, 10695, 15495, 20195]);
    expect(TIERS.map((t) => t.max)).toEqual([30, 40, 60, 80, 100, 150, 200, 250, 300, 400, 500, 750, 1000]);
    TIERS.slice(1).forEach((t, i) => expect(t.price).toBeGreaterThan(TIERS[i].price));
  });
  it('has the fixed prices', () => {
    expect([ANNUAL_ONLY.enkeltmand.price, ANNUAL_ONLY.aps.price, ANNUAL_ONLY.holding.price]).toEqual([3995, 5995, 1995]);
    expect(INCLUDED_EMPLOYEES).toBe(5);
    expect(EXTRA_EMPLOYEE_PRICE).toBe(195);
    expect(ECONOMIC_ADDON_PRICE).toBe(100);
    expect(ADVISORY_HOURLY).toBe(495);
  });
  it('formats with non-breaking spaces', () => {
    expect(kr(1495)).toBe('1.495\u00a0kr.');
    expect(EX_MOMS).toBe('ekskl.\u00a0moms');
    expect(fromPrice()).toBe(795);
    expect(annualFromPrice()).toBe(1995);
  });
  it('quotes a komplet company with extra employees', () => {
    const a = quoteSignup([{ service: 'komplet', tier: 60, employees: 3, economic: false }]);
    expect(a.monthlyTotal).toBe(1495);
    const b = quoteSignup([{ service: 'komplet', tier: 60, employees: 8, economic: false }]);
    expect(b.monthlyTotal).toBe(1495 + 3 * 195);
    expect(b.monthlyTotal).toBe(2080);
    const c = quoteSignup([{ service: 'komplet', tier: 60, employees: 3, economic: true }]);
    expect(c.monthlyTotal).toBe(1595);
  });
  it('combines komplet and årsregnskab', () => {
    const q = quoteSignup([{ service: 'komplet', tier: 60, employees: 0, economic: false }, { service: 'aarsregnskab', type: 'holding' }]);
    expect(q.monthlyTotal).toBe(1495);
    expect(q.oneTimeTotal).toBe(1995);
  });
  it('rounds VAT to two decimals', () => {
    expect(vatOn(1495)).toEqual({ vat: 373.75, inclVat: 1868.75 });
    expect(vatOn(0.01).vat).toBe(0);
  });
  it('over 1.000 bilag is contact only without a price', () => {
    const q = quoteSignup([{ service: 'komplet', tier: 'over', employees: 0, economic: false }]);
    expect(q.hasContactOnly).toBe(true);
    expect(q.monthlyTotal).toBe(0);
  });
});
