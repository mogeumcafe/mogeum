import { describe, expect, it } from 'vitest';
import { project, roundCoord } from '../../src/domain/map';

describe('carte hors ligne', () => {
  it('arrondit les positions', () => { expect(roundCoord(48.856613, 2.352222)).toEqual([48.857, 2.352]); });
  it('un seul lieu est centré', () => { expect(project({ A: [48.8, 2.3] }, 300, 200).A).toEqual({ x: 150, y: 100 }); });
  it('le nord est en haut, l’est à droite, tout reste dans le cadre', () => {
    const p = project({ N: [48.9, 2.3], S: [48.8, 2.3], E: [48.85, 2.4] }, 300, 300);
    expect(p.N.y).toBeLessThan(p.S.y); expect(p.E.x).toBeGreaterThan(p.N.x);
    for (const v of Object.values(p)) { expect(v.x).toBeGreaterThanOrEqual(0); expect(v.x).toBeLessThanOrEqual(300); expect(v.y).toBeLessThanOrEqual(300); }
  });
});
