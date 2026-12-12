import { describe, expect, it } from 'vitest';
import { lastHomeEntry, whenLabel } from '../../src/domain/home';
import type { Entry } from '../../src/domain/types';

const e = (at: number, where: 'home' | 'out', guest = false): Entry => ({ at, drink: 'Latte', cat: 'latte', where, guest });
describe('accueil', () => {
  const now = new Date(2026, 11, 12, 10, 0).getTime();
  it('libellés relatifs', () => {
    expect(whenLabel(new Date(2026, 11, 11, 8, 40).getTime(), now)).toBe('Hier matin, 8 h 40');
    expect(whenLabel(new Date(2026, 11, 12, 7, 5).getTime(), now)).toBe('Aujourd’hui matin, 7 h 05');
    expect(whenLabel(new Date(2026, 11, 10, 19, 0).getTime(), now)).toMatch(/soir, 19 h 00$/);
  });
  it('dernière boisson maison : ni invité ni dehors', () => {
    expect(lastHomeEntry([e(1, 'home'), e(5, 'out'), e(4, 'home', true), e(3, 'home')])?.at).toBe(3);
    expect(lastHomeEntry([])).toBeUndefined();
  });
});
