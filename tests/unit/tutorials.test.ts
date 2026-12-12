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

import { ROSETTA_PATHS } from '../../src/data/tutorials';
describe('guides animés : une animation distincte par étape', () => {
  it('chaque motif a 6 étapes, chacune avec un geste différent', () => {
    for (const a of ART) {
      expect(a.steps).toHaveLength(6);
      expect(new Set(a.steps.map((s) => s.gesture)).size).toBe(6);
      expect(new Set(a.steps.map((s) => s.text)).size).toBe(6);
      for (const s of a.steps) { expect(s.good && s.ifx && s.top && s.side && s.gauges).toBeTruthy(); }
    }
    expect(ART.map((a) => a.steps[0].gesture)).toEqual(['swirl', 'swirl', 'swirl']);
  });
  it('la rosetta se dessine en au moins 3 feuilles, chemins séparés', () => {
    expect(ROSETTA_PATHS.length).toBeGreaterThanOrEqual(3);
    expect(new Set(ROSETTA_PATHS).size).toBe(ROSETTA_PATHS.length);
  });
  it('les repères sont qualitatifs : positions de 0 à 100 ou nulles', () => {
    for (const a of ART) for (const s of a.steps) for (const [p] of s.gauges ?? []) expect(p === null || (p >= 0 && p <= 100)).toBe(true);
  });
});
