import { describe, expect, it } from 'vitest';
import { monthWrapped } from '../../src/domain/wrapped';
import type { Bean, Entry } from '../../src/domain/types';

const now = new Date(2026, 11, 20, 12).getTime();
const at = (day: number, h = 9) => new Date(2026, 11, day, h).getTime();
const e = (o: Partial<Entry>): Entry => ({ at: at(2), drink: 'Latte', cat: 'latte', where: 'home', ...o });
const beans = [{ id: 1, family: 'cafe', price: 14, weightG: 250 }] as Bean[];

describe('Wrapped du mois', () => {
  it('rien sans données du mois', () => { expect(monthWrapped([e({ at: new Date(2026, 10, 3).getTime() })], beans, now)).toBeNull(); });
  it('chiffres réels : total, jours actifs, top boisson et lieu, note, coût, invités exclus', () => {
    const w = monthWrapped([
      e({ at: at(1), drink: 'Latte', beanId: 1, doseG: 18, rating: 5 }), e({ at: at(1, 15), drink: 'Latte', beanId: 1, doseG: 18, rating: 3 }),
      e({ at: at(3), drink: 'Espresso', cat: 'espresso', where: 'out', place: 'Tanat Victoria', rating: 4 }), e({ at: at(4), drink: 'Espresso', cat: 'espresso', where: 'out', place: 'Tanat Victoria' }),
      e({ at: at(5), guest: true, drink: 'Cortado' })
    ], beans, now, 'fr-FR')!;
    expect(w.total).toBe(4); expect(w.daysActive).toBe(3); expect(w.home).toBe(2); expect(w.out).toBe(2);
    expect(w.topDrink).toEqual({ name: 'Espresso', count: 2 }); expect(w.topPlace).toEqual({ name: 'Tanat Victoria', count: 2 });
    expect(w.gramsHome).toBe(36); expect(w.avgRating).toBe(4); expect(w.ratedCount).toBe(3); expect(w.best?.rating).toBe(5);
    expect(w.cost?.total).toBeCloseTo(2.016, 3); expect(w.busiestDay?.count).toBe(2);
  });
});
