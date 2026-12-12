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
