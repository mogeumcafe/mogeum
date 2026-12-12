import { describe, expect, it } from 'vitest';
import { RECIPES, recipeStatus } from '../../src/data/recipes';
import { defaultGear } from '../../src/data/gear';

describe('recettes', () => {
  const own = defaultGear().own;
  const by = (id: string) => RECIPES.find((r) => r.id === id)!;
  it('espresso faisable avec la Bambino, balance et tamper', () => { expect(recipeStatus(by('espresso'), own).can).toBe(true); });
  it('Kalita Wave faisable, V60 Hario non possédé', () => { expect(recipeStatus(by('kalitawave'), own).can).toBe(true); const s = recipeStatus(by('v60'), own); expect(s.can).toBe(false); });
  it('chemex non possédé → manquant', () => { const s = recipeStatus(by('chemex'), own); expect(s.can).toBe(false); expect(s.missing).toContain('chemex'); });
  it('identifiants uniques', () => { expect(new Set(RECIPES.map((r) => r.id)).size).toBe(RECIPES.length); });
});

import { duplicateRecipe, listRecipes, recipeEntry } from '../../src/data/recipes';
describe('recettes : le matériel manquant ne masque rien', () => {
  const own = defaultGear().own;
  it('sans filtre, une recette à outil manquant reste listée et marquée', () => {
    const all = listRecipes('tout', own);
    const chemex = all.find((x) => x.r.id === 'chemex')!;
    expect(chemex.s.can).toBe(false); expect(chemex.s.missing).toContain('chemex');
    expect(all.length).toBe(RECIPES.length);
  });
  it('« seulement ce que je peux faire » ne filtre que sur demande', () => {
    expect(listRecipes('tout', own, true).every((x) => x.s.can)).toBe(true);
    expect(listRecipes('tout', own, true).length).toBeLessThan(listRecipes('tout', own, false).length);
  });
  it('les familles se filtrent, Tout les réunit', () => {
    expect(listRecipes('cafe', own).every((x) => x.r.family === 'cafe')).toBe(true);
    expect(listRecipes('the', own).length + listRecipes('cafe', own).length).toBe(listRecipes('tout', own).length);
  });
  it('nouvelles recettes présentes', () => {
    for (const id of ['matchalatte', 'ubelatte', 'bubbletea', 'theenoir']) expect(RECIPES.some((r) => r.id === id)).toBe(true);
  });
  it('chai : un pichet ou une casserole suffit, ni bouilloire ni théière', () => {
    const chai = RECIPES.find((r) => r.id === 'chai')!;
    expect(chai.tools).toEqual([]);
    expect(recipeStatus(chai, { pichet: true }).can).toBe(true);
    expect(recipeStatus(chai, { casserole: true }).can).toBe(true);
    expect(recipeStatus(chai, { bouil: true, theiere: true }).can).toBe(false);
  });
  it('dupliquer garde les quantités réglées ; enregistrer utilise la dose réglée', () => {
    const latte = RECIPES.find((r) => r.id === 'latte')!;
    const c = duplicateRecipe(latte, { coffeeG: 20, milkMl: 220, syrupMl: 10 }, 5);
    expect(c.name).toBe('Latte (copie)'); expect(c.steps[0].text).toContain('café 20 g'); expect(c.steps[0].text).toContain('sirop 10 ml'); expect(c.steps.length).toBe(latte.steps.length + 1);
    const e = recipeEntry(latte, { coffeeG: 20 }, { id: 7 } as never, 18, 1);
    expect(e.doseG).toBe(20); expect(e.beanId).toBe(7);
    expect(recipeEntry(RECIPES.find((r) => r.id === 'chai')!, undefined, { id: 7 } as never, undefined, 1).doseG).toBeUndefined();
  });
});
