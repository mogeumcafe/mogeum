import { describe, expect, it } from 'vitest';
import { cumulative, POUROVERS, stepAt } from '../../src/data/pourover';

describe('recettes à versements', () => {
  it('chaque recette totalise son eau', () => {
    for (const r of POUROVERS) expect(cumulative(r).at(-1)).toBe(r.waterG);
  });
  it('4:6 : 5 versements de 60 g toutes les 45 s', () => {
    const r = POUROVERS.find((x) => x.id === '46')!;
    expect(r.steps.length).toBe(5); expect(stepAt(r, 100)).toBe(2);
  });
  it('Hoffmann : bloom, puis 300 g, puis 500 g', () => {
    expect(cumulative(POUROVERS[0])).toEqual([60, 300, 500]);
  });
});

describe('scalePour', () => {
  it('garde les proportions et le total d’eau', async () => {
    const { POUROVERS, scalePour, cumulative } = await import('../../src/data/pourover');
    const q = scalePour(POUROVERS[0], 15, 250);
    expect(q.coffeeG).toBe(15); expect(q.waterG).toBe(250);
    expect(cumulative(q).at(-1)).toBe(250);
    expect(scalePour(POUROVERS[1], 20, 300)).toBe(POUROVERS[1]);
  });
});
