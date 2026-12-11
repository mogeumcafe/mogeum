import { describe, expect, it } from 'vitest';
import { beanFacts, beanLow, fmtEur, restDays, syrupFacts, syrupLow } from '../../src/domain/stock';
import type { Bean, Syrup } from '../../src/domain/types';

const bean: Bean = { family: 'cafe', name: 'Ethiopia Guji', origin: 'Éthiopie', roaster: 'Mangwon', price: 14.9, weightG: 250, remainingG: 142, doseG: 18, color: '#f80' };
const syrup: Syrup = { name: 'Vanille', brand: 'x', price: 9.9, volumeMl: 700, remainingMl: 60, doseMl: 15, color: '#fc5' };

describe('stock', () => {
  it('calcule doses restantes et prix pour un café', () => {
    const f = beanFacts(bean);
    expect(f.dosesLeft).toBe(7);
    expect(f.pricePerKg).toBeCloseTo(59.6, 1);
    expect(f.pricePerDose).toBeCloseTo(1.07, 2);
  });
  it('calcule le prix par boisson pour un sirop', () => {
    const f = syrupFacts(syrup);
    expect(f.dosesLeft).toBe(4);
    expect(f.pricePerDrink).toBeCloseTo(0.21, 2);
  });
  it('signale un stock bas', () => {
    expect(beanLow({ ...bean, remainingG: 24 })).toBe(true);
    expect(beanLow(bean)).toBe(false);
    expect(syrupLow(syrup)).toBe(true);
  });
  it('formate les euros à la française', () => expect(fmtEur(14.9)).toBe('14,90 €'));
  it('jours de repos depuis la torréfaction', () => {
    expect(restDays('2026-11-24', new Date(2026, 11, 11).getTime())).toBe(17);
    expect(restDays(undefined, Date.now())).toBeUndefined();
  });
});
