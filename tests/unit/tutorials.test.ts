import { describe, expect, it } from 'vitest';
import { ART, POUR_GESTURE } from '../../src/data/tutorials';

describe('guides de geste', () => {
  it('chaque motif a des étapes, une astuce et un geste connu', () => {
    for (const a of [...ART, POUR_GESTURE]) { expect(a.steps.length).toBeGreaterThanOrEqual(2); expect(a.tip.length).toBeGreaterThan(10); }
    expect(ART.map((a) => a.id)).toEqual(['heart', 'rosetta', 'tulip']);
  });
});

import { pourGuide } from '../../src/data/tutorials';
describe('geste du versement par recette', () => {
  it('4:6 : au centre ; Hoffmann : spirale', () => {
    expect(pourGuide('center').steps[1].gesture).toBe('center'); expect(pourGuide('spiral').steps[1].gesture).toBe('spiral');
  });
});
