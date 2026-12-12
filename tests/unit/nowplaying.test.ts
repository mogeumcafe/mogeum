import { describe, expect, it } from 'vitest';
import { fmtClock, silentWav } from '../../src/domain/nowplaying';

describe('chrono dans le lecteur système', () => {
  it('format m:ss', () => { expect(fmtClock(23)).toBe('0:23'); expect(fmtClock(125.9)).toBe('2:05'); });
  it('WAV silencieux valide : en-tête RIFF, 8 bits, données à 128', () => {
    const b = silentWav(1, 8000); const v = new DataView(b.buffer);
    expect(String.fromCharCode(...b.slice(0, 4))).toBe('RIFF'); expect(String.fromCharCode(...b.slice(8, 12))).toBe('WAVE');
    expect(v.getUint16(34, true)).toBe(8); expect(v.getUint32(40, true)).toBe(8000); expect(b.length).toBe(44 + 8000);
    expect(new Set(b.slice(44))).toEqual(new Set([128]));
  });
});
