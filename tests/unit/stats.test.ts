import { describe, expect, it } from 'vitest';
import { buckets, startOfWeek, summarize, weeklyTotals, DAY_MS, doseCost } from '../../src/domain/stats';
import type { Entry } from '../../src/domain/types';

// Vendredi 11 décembre 2026, 9 h
const now = new Date(2026, 11, 11, 9).getTime();
const mon = startOfWeek(now);
const e = (dayOff: number, cat: Entry['cat'], where: Entry['where'], doseG?: number): Entry => ({ at: mon + dayOff * DAY_MS + 8 * 3_600_000, drink: 'x', cat, where, doseG });

describe('stats', () => {
  const data = [e(0, 'latte', 'home', 18), e(0, 'espresso', 'out'), e(1, 'latte', 'home', 18), e(4, 'latte', 'home', 18)];
  it('le lundi est le début de semaine', () => {
    expect(new Date(mon).getDay()).toBe(1);
  });
  it('découpe la semaine en 7 jours avec maison / extérieur', () => {
    const b = buckets(data, 'week', now);
    expect(b).toHaveLength(7);
    expect(b[0].home).toBe(1);
    expect(b[0].out).toBe(1);
    expect(b[4].home).toBe(1);
    expect(b[5].home + b[5].out).toBe(0);
  });
  it('résume : un latte = une boisson, grammes de grains à la maison', () => {
    const s = summarize(data);
    expect(s.total).toBe(4);
    expect(s.byCat.latte).toBe(3);
    expect(s.gramsHome).toBe(54);
    expect(s.latteShare).toBe(75);
  });
  it('découpe le mois en 4 semaines et l’année en 12 mois', () => {
    expect(buckets(data, 'month', now)).toHaveLength(4);
    expect(buckets(data, 'year', now)).toHaveLength(12);
  });
  it('série hebdomadaire sur 8 semaines', () => {
    const w = weeklyTotals(data, now, 8);
    expect(w).toHaveLength(8);
    expect(w[7].total).toBe(4);
  });
});

import { canConclude, shotsFor } from '../../src/domain/stats';
describe('comparaison de shots', () => {
  const mk = (at: number, o: Record<string, unknown> = {}) => ({ at, drink: 'Espresso', cat: 'espresso' as const, where: 'home' as const, beanId: 1, doseG: 18, yieldG: 36, ...o });
  it('filtre par café, plus récent d’abord, ratio réel', () => {
    const s = shotsFor([mk(1), mk(3, { yieldG: 40 }), mk(2, { beanId: 2 }), mk(4, { where: 'out' }), mk(5, { cat: 'filtre' })], 1);
    expect(s.map((x) => x.at)).toEqual([3, 1]); expect(s[0].ratio).toBe(2.2);
  });
  it('pas de conclusion sous 3 essais', () => {
    expect(canConclude(shotsFor([mk(1), mk(2)], 1))).toBe(false);
    expect(canConclude(shotsFor([mk(1), mk(2), mk(3)], 1))).toBe(true);
  });
});

describe('coût des grains', () => {
  it('prix ÷ poids × dose, ignore les sachets sans prix', () => {
    const beans = [{ id: 1, family: 'cafe', price: 14, weightG: 250 }, { id: 2, family: 'cafe', price: 0, weightG: 250 }, { id: 3, family: 'the', price: 20, weightG: 100 }] as never[];
    const c = doseCost([{ beanId: 1, doseG: 18 }, { beanId: 2, doseG: 18 }, { beanId: 3, doseG: 4 }, { doseG: 10 }] as never[], beans);
    expect(c.total).toBeCloseTo(1.008, 3); expect(c.count).toBe(1); expect(c.skipped).toBe(1);
  });
});
