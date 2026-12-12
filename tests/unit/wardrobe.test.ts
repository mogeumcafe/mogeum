import { describe, expect, it } from 'vitest';
import { COUNTRIES, ITEMS, resolveLook } from '../../src/domain/wardrobe';

describe('garde-robe de Lemur-nim', () => {
  it('sans rien : le gat par défaut', () => { expect(resolveLook(['gat'], {}).costume).toEqual(['gat']); });
  it('un thème de pays habille tête, cou et main', () => {
    const r = resolveLook(['gat'], { country: 'fr' });
    expect(r.costume).toEqual(['beret', 'flagscarf', 'croissant']); expect(r.flag).toEqual(COUNTRIES[1].flag);
  });
  it('mes choix priment sur le thème du pays', () => {
    expect(resolveLook(['gat'], { country: 'fr', head: 'headphones', hand: 'cup' }).costume).toEqual(['headphones', 'flagscarf', 'cup']);
  });
  it('une fête garde la tête du contexte mais ajoute lunettes et objet', () => {
    const r = resolveLook(['santa'], { head: 'beret', face: 'glasses', country: 'it' });
    expect(r.costume[0]).toBe('santa'); expect(r.costume).not.toContain('beret'); expect(r.costume).toContain('glasses');
  });
  it('chaque objet a un emplacement et un nom', () => { for (const i of ITEMS) { expect(i.name).toBeTruthy(); expect(['head', 'face', 'neck', 'hand']).toContain(i.slot); } });
});
