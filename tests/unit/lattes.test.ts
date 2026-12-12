import { describe, expect, it } from 'vitest';
import { latteStats } from '../../src/domain/lattes';
import type { Entry, Syrup } from '../../src/domain/types';

const e = (at: number, o: Partial<Entry> = {}): Entry => ({ at, drink: 'Latte', cat: 'latte', where: 'home', ...o });
describe('vue Lattes', () => {
  const syrups = [{ id: 1, name: 'Vanille' }] as Syrup[];
  it('pas de conclusion sous 3 lattes', () => { expect(latteStats([e(1), e(2)], syrups)).toBeNull(); });
  it('proportions, sirop et lait habituels, dernière note', () => {
    const s = latteStats([e(1, { iced: true, syrupId: 1, milkType: 'Avoine', rating: 3 }), e(2, { syrupId: 1, milkType: 'Avoine', rating: 5 }), e(3, { milkType: 'Entier' }), e(9, { guest: true, rating: 1 }), e(4, { cat: 'espresso' })], syrups)!;
    expect(s.count).toBe(3); expect(s.icedShare).toBe(33); expect(s.syrup).toBe('Vanille'); expect(s.milk).toBe('Avoine'); expect(s.lastRating).toBe(5);
  });
});
