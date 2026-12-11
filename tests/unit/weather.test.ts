import { describe, expect, it } from 'vitest';
import { fromWmo, roundCoord } from '../../src/services/weather';

describe('météo', () => {
  it('arrondit la position à ~10 km', () => {
    expect(roundCoord(48.85661)).toBe(48.9);
    expect(roundCoord(2.35222)).toBe(2.4);
  });
  it('traduit les codes WMO', () => {
    expect(fromWmo(61, 9).rain).toBe(true);
    expect(fromWmo(73, -1).snow).toBe(true);
    expect(fromWmo(0, 31)).toEqual({ tempC: 31, rain: false, snow: false });
  });
});
