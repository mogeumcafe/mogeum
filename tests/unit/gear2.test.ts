import { describe, expect, it } from 'vitest';
import { addCustomTool, defaultGear, grinderLabel, removeCustomTool, switchGrinder } from '../../src/data/gear';

describe('matériel personnalisable', () => {
  it('changer de moulin mémorise les clics de chacun', () => {
    let g = defaultGear(); g.grind.esp = 11;
    g = switchGrinder(g, 2); expect(g.grind.esp).toBe(9);          // valeurs de départ
    g.grind.esp = 14;
    g = switchGrinder(g, 0); expect(g.grind.esp).toBe(11);         // le premier retrouve ses clics
    g = switchGrinder(g, 2); expect(g.grind.esp).toBe(14);
  });
  it('« Autre moulin… » prend le nom saisi', () => {
    const g = { ...defaultGear(), grinder: 8, grinderName: 'Mon Kingrinder' };
    expect(grinderLabel(g)).toBe('Mon Kingrinder');
  });
  it('ajoute puis retire un outil hors catalogue', () => {
    let g = addCustomTool(defaultGear(), ' Siphon ', 'Méthodes café');
    expect(g.custom?.[0].name).toBe('Siphon'); expect(g.own[g.custom![0].id]).toBe(true);
    expect(addCustomTool(g, '  ', 'Autre')).toBe(g);
    g = removeCustomTool(g, g.custom![0].id); expect(g.custom).toEqual([]);
  });
});
