import { describe, expect, it } from 'vitest';
import { customFeteState } from '../../src/domain/holidays';
import { resolveContext } from '../../src/domain/context';
import { FETE_CATALOG } from '../../src/data/fetes';
import type { CustomFete } from '../../src/domain/types';

const mk = (name: string, over: Partial<CustomFete> = {}): CustomFete => ({ ...FETE_CATALOG.find((c) => c.name === name)!, id: 'x', enabled: true, ...over });
const S = { birthdays: [], ramadanOffset: 0, eidOffset: 0 };

describe('fêtes personnalisées', () => {
  it('date fixe avec avance', () => {
    const f = mk('Fête de la musique');
    expect(customFeteState(f, new Date(2026, 5, 21))).toEqual({ active: true, daysUntil: 0 });
    expect(customFeteState(f, new Date(2026, 5, 20)).daysUntil).toBe(1);
    expect(customFeteState(f, new Date(2026, 5, 22)).active).toBe(false);
  });
  it('jour de semaine : Thanksgiving 2026 = 26 nov', () => {
    expect(customFeteState(mk('Thanksgiving'), new Date(2026, 10, 26)).daysUntil).toBe(0);
  });
  it('fête des mères = dernier dimanche de mai (31 mai 2026)', () => {
    expect(customFeteState(mk('Fête des mères'), new Date(2026, 4, 31)).active).toBe(true);
  });
  it('période à cheval sur deux années', () => {
    const f = mk('Nouvel An', { kind: 'range', month: 11, day: 30, endMonth: 0, endDay: 2, lead: 0 });
    expect(customFeteState(f, new Date(2027, 0, 1)).active).toBe(true);
    expect(customFeteState(f, new Date(2027, 0, 5)).active).toBe(false);
  });
  it('désactivée → inactive', () => { expect(customFeteState(mk('Nouvel An', { enabled: false }), new Date(2026, 0, 1)).active).toBe(false); });
  it('le contexte reflète la fête perso, mais pas devant un anniversaire', () => {
    const f = mk('Fête de la musique');
    const r = resolveContext(new Date(2026, 5, 21, 10), { ...S, customFetes: [f] });
    expect(r.ctx.label).toBe('Fête de la musique'); expect(r.ctx.picks).toHaveLength(3);
    const r2 = resolveContext(new Date(2026, 5, 21, 10), { ...S, birthdays: [{ d: 21, m: 5 }], customFetes: [f] });
    expect(r2.ctx.key).toBe('anniv');
  });
  it('une fête intégrée peut être désactivée', () => {
    const r = resolveContext(new Date(2026, 9, 31, 10), { ...S, fetesOff: ['halloween'] });
    expect(r.ctx.key).not.toBe('halloween');
  });
});
