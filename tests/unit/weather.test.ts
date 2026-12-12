import { describe, expect, it } from 'vitest';
import { fromWmo, roundCoord } from '../../src/services/weather';

describe('météo', () => {
  it('arrondit la position à ~500 m (0,005°)', () => {
    expect(roundCoord(48.85661)).toBe(48.855);
    expect(roundCoord(2.35222)).toBe(2.35);
    expect(Math.abs(roundCoord(48.8584) - 48.8584)).toBeLessThanOrEqual(0.0025);
  });
  it('traduit les codes WMO', () => {
    expect(fromWmo(61, 9).rain).toBe(true);
    expect(fromWmo(73, -1).snow).toBe(true);
    expect(fromWmo(0, 31)).toEqual({ tempC: 31, rain: false, snow: false });
  });
});
