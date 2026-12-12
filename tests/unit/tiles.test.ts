import { describe, expect, it } from 'vitest';
import { tileView, worldPx } from '../../src/domain/tiles';

describe('fond de carte en ligne', () => {
  it('Paris à z=10 tombe sur la bonne tuile (OSM : 518/352)', () => {
    const p = worldPx(48.8566, 2.3522, 10);
    expect([Math.floor(p.x / 256), Math.floor(p.y / 256)]).toEqual([518, 352]);
  });
  it('tous les points restent dans le cadre et des tuiles sont listées', () => {
    const v = tileView({ A: [48.853, 2.349], B: [48.866, 2.372] }, 330, 220)!;
    expect(v.tiles.length).toBeGreaterThan(0);
    for (const p of Object.values(v.pts)) { expect(p.x).toBeGreaterThanOrEqual(0); expect(p.x).toBeLessThanOrEqual(330); expect(p.y).toBeGreaterThanOrEqual(0); expect(p.y).toBeLessThanOrEqual(220); }
    expect(v.tiles[0].url).toMatch(/^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/);
  });
  it('aucun point, aucune vue', () => { expect(tileView({}, 330, 220)).toBeNull(); });
});
