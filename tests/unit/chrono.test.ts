import { describe, expect, it } from 'vitest';
import { fmtChrono, timeVerdict } from '../../src/domain/chrono';

describe('chrono', () => {
  it('formate', () => { expect(fmtChrono(0)).toBe('0.0'); expect(fmtChrono(27400)).toBe('27.4'); expect(fmtChrono(65200)).toBe('1:05.2'); });
  it('constat', () => { expect(timeVerdict(10).kind).toBe('wait'); expect(timeVerdict(27).kind).toBe('ok'); expect(timeVerdict(41).kind).toBe('long'); });
});
