import { describe, expect, it } from 'vitest';
import { applyProfile, defaultGear, parseProfile } from '../../src/data/gear';

describe('matériel', () => {
  it('pré-coche le matériel de l’utilisateur', () => {
    const g = defaultGear();
    expect(g.own.bambino && g.own.pdn && g.own.psp && g.own.moka && g.own.kalita).toBe(true);
    expect(g.own.chemex).toBeFalsy();
    expect(g.baskets.dn).toEqual([18, 36]);
  });
  it('importe un profil JSON valide', () => {
    const r = parseProfile('{ "outil": "moulin", "modele": "Timemore C5s ESP Pro", "reglages": { "espresso": 10, "v60": 21 }, "unite": "clics" }');
    expect(r.ok).toBe(true);
    if (r.ok) {
      const g = applyProfile(defaultGear(), r.profile);
      expect(g.grind.esp).toBe(10);
      expect(g.grind.v60).toBe(21);
    }
  });
  it('refuse un profil invalide', () => {
    expect(parseProfile('pas du json').ok).toBe(false);
    expect(parseProfile('{ "outil": "moulin" }').ok).toBe(false);
    expect(parseProfile('{ "outil": "x", "modele": "y", "reglages": { "a": "b" } }').ok).toBe(false);
  });
});
