import { describe, expect, it } from 'vitest';
import { buildEntry, initialPrepare, nextInVisit } from '../../src/domain/prepare';
import { defaultGear, migrateGear } from '../../src/data/gear';
import type { Pick } from '../../src/domain/contexts';
import type { Syrup } from '../../src/domain/types';

const pick = { name: 'Latte vanille', cat: 'latte', iced: false, syrup: 'vanille' } as unknown as Pick;
const syrup = { id: 3, name: 'Vanille', doseMl: 2.5 } as unknown as Syrup;

describe('préparer', () => {
  it('la mouture espresso par défaut vient du matériel (9 par défaut)', () => {
    expect(initialPrepare(pick, 'Entier').grind).toBe(9);
    expect(initialPrepare(pick, 'Entier', 11).grind).toBe(11);
  });
  it('à la maison, le sirop est déduit', () => {
    const e = buildEntry(initialPrepare(pick, 'Entier'), undefined, syrup, 0);
    expect(e.syrupId).toBe(3); expect(e.syrupMl).toBe(2.5);
  });
  it('en sortie, aucun sirop maison n’est déduit', () => {
    const e = buildEntry({ ...initialPrepare(pick, 'Entier'), where: 'out' }, undefined, syrup, 0);
    expect(e.syrupId).toBeUndefined(); expect(e.syrupMl).toBeUndefined();
  });
});

describe('migration du matériel', () => {
  it('v60k devient kalita et les clés Kalita Wave existent', () => {
    const old = defaultGear(); delete old.own.kalita; old.own.v60k = true; delete old.grind.kalita; delete old.doses.kalita;
    const g = migrateGear(old);
    expect(g.own.kalita).toBe(true); expect('v60k' in g.own).toBe(false);
    expect(g.grind.kalita).toBe(23); expect(g.doses.kalita).toBe(16);
  });
});

describe('pâtisserie avec prix', () => {
  it('le prix de la pâtisserie est lu, et ignoré sans pâtisserie', () => {
    const s = { ...initialPrepare(pick, 'Entier'), where: 'out' as const, place: 'Café X', price: '4,50', pastry: 'Cookie', pastryPrice: '3,2' };
    const e = buildEntry(s, undefined, undefined, 1);
    expect(e.price).toBe(4.5); expect(e.pastryPrice).toBe(3.2);
    expect(buildEntry({ ...s, pastry: null }, undefined, undefined, 1).pastryPrice).toBeUndefined();
  });
});

describe('panier du matériel', () => {
  it('dose et sortie viennent du panier choisi', () => {
    const s = initialPrepare(pick, 'Entier', 9, [16, 40]);
    expect([s.dose, s.yieldG]).toEqual([16, 40]);
    expect([initialPrepare(pick, 'Entier').dose, initialPrepare(pick, 'Entier').yieldG]).toEqual([18, 36]);
  });
});

describe('visite à plusieurs éléments', () => {
  it('les éléments partagent la visite et le lieu', () => {
    const s = { ...initialPrepare(pick, 'Entier'), where: 'out' as const, place: 'Café X', price: '4', pastry: 'Cookie' };
    const n = nextInVisit(s, 'v1');
    expect(n.place).toBe('Café X'); expect(n.price).toBe(''); expect(n.pastry).toBeNull();
    expect(buildEntry(n, undefined, undefined, 1).visitId).toBe('v1');
    expect(buildEntry({ ...n, where: 'home' }, undefined, undefined, 1).visitId).toBeUndefined();
  });
});
