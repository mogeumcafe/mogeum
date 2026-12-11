import { expect, it } from 'vitest';
import { fmtTemp } from '../../src/domain/units';
it('températures', () => { expect(fmtTemp(90)).toBe('90 °C'); expect(fmtTemp(100, 'f')).toBe('212 °F'); expect(fmtTemp(0, 'f')).toBe('32 °F'); });
