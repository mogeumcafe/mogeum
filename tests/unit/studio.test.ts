import { describe, expect, it } from 'vitest';
import { cardFacts, SIZES } from '../../src/features/studio/render';
import type { Entry } from '../../src/domain/types';

const e = (o: Partial<Entry>): Entry => ({ at: 0, drink: 'Latte', cat: 'latte', where: 'home', ...o });
describe('studio', () => {
  it('n’affiche que des faits saisis', () => {
    expect(cardFacts(e({}))).toEqual(['Maison']);
    expect(cardFacts(e({ doseG: 18, yieldG: 36, timeS: 28, milkType: 'Avoine', pastry: 'Cookie', where: 'out', place: 'Café X' }))).toEqual(['18 g → 36 g', '28 s', 'Avoine', '+ cookie', 'Café X']);
  });
  it('formats', () => { expect(SIZES.story).toEqual([1080, 1920]); expect(SIZES.carre[0]).toBe(SIZES.carre[1]); });
});
