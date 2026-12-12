import { describe, expect, it } from 'vitest';
import { fmtRemaining, isReady, remainingMs, startTimer } from '../../src/domain/longtimer';

describe('minuteurs longs', () => {
  it('cold brew 14 h : reste 14 h, puis prêt', () => {
    const t = startTimer('Cold brew', 14, 1000);
    expect(fmtRemaining(remainingMs(t, 1000))).toBe('14 h 00');
    expect(fmtRemaining(remainingMs(t, 1000 + 3_600_000 * 2 + 18 * 60_000))).toBe('11 h 42');
    expect(isReady(t, 1000 + 14 * 3_600_000)).toBe(true);
    expect(fmtRemaining(0)).toBe('prêt');
  });
  it('quelques minutes', () => { expect(fmtRemaining(8 * 60_000)).toBe('8 min'); });
});
