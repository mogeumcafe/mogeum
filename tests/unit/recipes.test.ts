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
