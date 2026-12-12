import { describe, expect, it } from 'vitest';
import { cleanRecipe, groupSteps } from '../../src/domain/myrecipes';

describe('recettes perso', () => {
  it('moudre et faire mousser le lait se font en même temps', () => {
    const g = groupSteps([{ text: 'Moudre', timerS: 20 }, { text: 'Mousser le lait', withPrev: true, timerS: 30 }, { text: 'Verser' }]);
    expect(g.map((x) => x.length)).toEqual([2, 1]);
  });
  it('nettoie le brouillon', () => {
    const r = cleanRecipe({ id: 'a', name: ' Latte ', createdAt: 1, steps: [{ text: ' ', withPrev: true }, { text: 'Moudre', withPrev: true, timerS: -3 }] });
    expect(r?.steps).toEqual([{ text: 'Moudre', withPrev: false, timerS: undefined }]);
    expect(cleanRecipe({ id: 'b', name: '', createdAt: 1, steps: [{ text: 'x' }] })).toBeNull();
  });
});

import { myRecipeEntry } from '../../src/domain/myrecipes';
describe('enregistrer une recette perso sans la suivre', () => {
  const r = { id: 'a', name: 'Mon latte', steps: [{ text: 'x' }], createdAt: 1, cat: 'latte' as const };
  it('café : dose du panier décomptée du sachet ; filtre : dose V60 ; autre : aucun stock touché', () => {
    expect(myRecipeEntry(r, { id: 4 } as never, { basket: [16, 32], v60: 15 }, 5)).toEqual({ at: 5, drink: 'Mon latte', cat: 'latte', where: 'home', beanId: 4, doseG: 16 });
    expect(myRecipeEntry({ ...r, cat: 'filtre' }, { id: 4 } as never, { v60: 15 }, 5).doseG).toBe(15);
    expect(myRecipeEntry({ ...r, cat: undefined }, { id: 4 } as never, { v60: 15 }, 5)).toMatchObject({ cat: 'autre', beanId: undefined, doseG: undefined });
    expect(myRecipeEntry(r, undefined, { v60: 15 }, 5).beanId).toBeUndefined();
  });
});
