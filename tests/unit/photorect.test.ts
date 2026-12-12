import { describe, expect, it } from 'vitest';
import { photoRect } from '../../src/features/studio/render';

describe('cadrage de la photo', () => {
  it('sans zoom, la photo est centrée et couvre la carte', () => {
    const r = photoRect(4000, 3000, 1080, 1350);
    expect(r.h).toBeCloseTo(1350); expect(r.x).toBeCloseTo(-(r.w - 1080) / 2);
  });
  it('avec zoom et décalage extrêmes, aucun vide ne apparaît', () => {
    for (const o of [-5, -1, 0, 1, 5]) { const r = photoRect(3000, 3000, 1080, 1920, 2, o, o); expect(r.x).toBeLessThanOrEqual(0.001); expect(r.x + r.w).toBeGreaterThanOrEqual(1079.9); expect(r.y).toBeLessThanOrEqual(0.001); expect(r.y + r.h).toBeGreaterThanOrEqual(1919.9); }
  });
});
