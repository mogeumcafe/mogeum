import { describe, expect, it } from 'vitest';
import { gongfuTimes, teaTip, waterMl } from '../../src/domain/tea';

describe('thé', () => {
  it('gongfu : temps croissants', () => {
    const t = gongfuTimes(180, 5);
    expect(t).toHaveLength(5); expect(t[0]).toBe(30);
    for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]);
  });
  it('au moins 10 s, au moins une infusion', () => { expect(gongfuTimes(20, 0)[0]).toBe(10); });
  it('conseils et eau', () => { expect(teaTip('Thé vert')).toMatch(/80/); expect(waterMl(5)).toBe(100); });
});
