import { describe, expect, it } from 'vitest';
import { blackFriday, easterSunday, isRamadan, nthWeekday, activeFetes, season } from '../../src/domain/holidays';
import { resolveContext } from '../../src/domain/context';

const settings = { birthdays: [{ d: 28, m: 2 }, { d: 21, m: 2 }, { d: 6, m: 8 }], ramadanOffset: 0, eidOffset: 0 };

describe('holidays', () => {
  it('calcule Pâques', () => {
    expect(easterSunday(2026).toDateString()).toBe(new Date(2026, 3, 5).toDateString());
    expect(easterSunday(2027).toDateString()).toBe(new Date(2027, 2, 28).toDateString());
  });
  it('trouve le Black Friday (dernier vendredi de novembre)', () => {
    expect(blackFriday(2026).toDateString()).toBe(new Date(2026, 10, 27).toDateString());
  });
  it('gère le n-ième jour de semaine', () => {
    expect(nthWeekday(2026, 10, 3, 4).getDate()).toBe(26); // Thanksgiving 2026 (4e jeudi)
  });
  it('détecte le Ramadan 2027 autour du 8 février', () => {
    expect(isRamadan(new Date(2027, 1, 15))).toBe(true);
    expect(isRamadan(new Date(2027, 5, 15))).toBe(false);
  });
  it('active un anniversaire perso le jour J', () => {
    const f = activeFetes(new Date(2027, 2, 28), { ...settings });
    expect(f.some((x) => x.key === 'anniv')).toBe(true);
    expect(activeFetes(new Date(2027, 2, 29), { ...settings }).some((x) => x.key === 'anniv')).toBe(false);
  });
  it('saisons', () => {
    expect(season(new Date(2026, 6, 10))).toBe('ete');
    expect(season(new Date(2026, 11, 11))).toBe('hiver');
  });
});

describe('context', () => {
  it('fête avant météo', () => {
    const r = resolveContext(new Date(2026, 11, 11), settings, { tempC: 2, rain: true, snow: false });
    expect(r.ctx.key).toBe('noel');
    expect(r.tag).toContain('Noël dans 14');
  });
  it('météo avant saison', () => {
    const r = resolveContext(new Date(2026, 4, 12), settings, { tempC: 9, rain: true, snow: false });
    expect(r.ctx.key).toBe('pluie');
  });
  it('saison sans météo', () => {
    expect(resolveContext(new Date(2026, 7, 12, 15), settings).ctx.key).toBe('ete');
  });
  it('respecte le contexte forcé', () => {
    expect(resolveContext(new Date(2026, 7, 12), { ...settings, forcedContext: 'halloween' }).ctx.key).toBe('halloween');
  });
});
