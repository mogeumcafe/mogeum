import { describe, expect, it } from 'vitest';
import { groupPlaces } from '../../src/domain/places';
import type { Entry } from '../../src/domain/types';

const e = (o: Partial<Entry>): Entry => ({ at: 1, drink: 'Latte', cat: 'latte', where: 'out', ...o });
describe('adresses', () => {
  it('groupe, compte et trouve le choix habituel', () => {
    const p = groupPlaces([e({ place: 'A', drink: 'Cortado', at: 1 }), e({ place: 'A', drink: 'Cortado', at: 5 }), e({ place: 'A', drink: 'Latte' }), e({ place: 'B' }), e({ where: 'home', place: 'A' })]);
    expect(p.map((x) => x.name)).toEqual(['A', 'B']);
    expect(p[0].visits).toBe(3); expect(p[0].usual).toBe('Cortado'); expect(p[0].last).toBe(5);
  });
  it('prix moyen seulement si des prix sont saisis', () => {
    expect(groupPlaces([e({ place: 'A' })])[0].avgPrice).toBeUndefined();
    expect(groupPlaces([e({ place: 'A', price: 4 }), e({ place: 'A', price: 5 }), e({ place: 'A' })])[0].avgPrice).toBe(4.5);
  });
});

import { groupPlaces as gp } from '../../src/domain/places';
describe('visites à plusieurs éléments', () => {
  it('une visite = un passage, même avec boisson + pâtisserie', () => {
    const e = (at: number, visitId?: string) => ({ at, drink: 'Latte', cat: 'latte', where: 'out', place: 'X', visitId }) as never;
    expect(gp([e(1, 'a'), e(2, 'a'), e(3)])[0].visits).toBe(2);
  });
});
