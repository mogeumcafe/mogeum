import { describe, expect, it } from 'vitest';
import { buildEntry, initialPrepare, nextInVisit, cleanExtra, readDraft, quickEntry, QUICK_DRINKS, pourEntry } from '../../src/domain/prepare';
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

describe('mes champs et brouillon', () => {
  it('ne garde que les champs remplis', () => {
    expect(cleanExtra({ Ambiance: ' calme ', Vide: ' ' })).toEqual({ Ambiance: 'calme' });
    expect(cleanExtra({})).toBeUndefined();
  });
  it('le brouillon récent est repris, l\u2019ancien ou le corrompu non', () => {
    const st = initialPrepare(pick, 'Entier');
    const raw = JSON.stringify({ at: 1000, st });
    expect(readDraft(raw, 2000)?.pick.name).toBe('Latte vanille');
    expect(readDraft(raw, 1000 + 7 * 3_600_000)).toBeNull();
    expect(readDraft('{oups', 2000)).toBeNull(); expect(readDraft(null, 2000)).toBeNull();
  });
});

describe('motif de latte art', () => {
  it('le motif n\u2019est gardé que s\u2019il y a du lait', () => {
    const s = { ...initialPrepare(pick, 'Entier'), art: 'rosetta' };
    expect(buildEntry(s, undefined, undefined, 1).art).toBe('rosetta');
    expect(buildEntry({ ...s, milk: 'Sans lait' }, undefined, undefined, 1).art).toBeUndefined();
  });
});

describe('servir vite', () => {
  it('invité : dose du panier, stock décompté, marqué invité ; pour moi : pas marqué', () => {
    const bean = { id: 4, family: 'cafe' } as never;
    const g = quickEntry(QUICK_DRINKS[0], bean, 'Entier', 10, [16, 32], true, 5);
    expect(g.guest).toBe(true); expect(g.doseG).toBe(16); expect(g.yieldG).toBe(32); expect(g.grind).toBe(10); expect(g.beanId).toBe(4); expect(g.syrupId).toBeUndefined();
    expect(quickEntry(QUICK_DRINKS[4], bean, 'Avoine', 9, undefined, false, 5)).toMatchObject({ drink: 'Latte', doseG: 18, milkType: 'Avoine' });
    expect(quickEntry(QUICK_DRINKS[4], bean, 'Avoine', 9, undefined, false, 5).guest).toBeUndefined();
  });
});

describe('recette à versements sans compagnon', () => {
  it('s\u2019enregistre avec la dose de la recette, décomptée du sachet', () => {
    expect(pourEntry('V60 Hoffmann', 30, { id: 2 } as never, 7)).toEqual({ at: 7, drink: 'V60 Hoffmann', cat: 'filtre', where: 'home', beanId: 2, doseG: 30 });
  });
});
