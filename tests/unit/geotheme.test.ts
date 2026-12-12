import { describe, expect, it } from 'vitest';
import { cleanTheme, distanceKm, zoneById, zoneFor, ZONES, type ThemeZone } from '../../src/domain/geotheme';

describe('thèmes de lieu', () => {
  it('distance Paris–Londres ≈ 344 km', () => { expect(Math.round(distanceKm(48.8566, 2.3522, 51.5072, -0.1276))).toBeGreaterThan(335); expect(Math.round(distanceKm(48.8566, 2.3522, 51.5072, -0.1276))).toBeLessThan(350); });
  it('devine la zone', () => {
    expect(zoneFor(48.86, 2.34)?.id).toBe('paris');        // pied de la tour Eiffel
    expect(zoneFor(48.39, -4.49)?.id).toBe('bretagne');    // Brest
    expect(zoneFor(51.5, -0.12)?.id).toBe('londres');
    expect(zoneFor(37.55, 126.99)?.id).toBe('seoul');
    expect(zoneFor(45.76, 4.83)).toBeNull();               // Lyon : aucune zone, pas de thème inventé
  });
  it('chaque zone a un identifiant unique et une phrase', () => {
    expect(new Set(ZONES.map((z) => z.id)).size).toBe(ZONES.length);
    for (const z of ZONES) expect(z.line.length).toBeGreaterThan(10);
    expect(zoneById('paris')?.hand).toBe('eiffel');
  });
});

describe('thèmes perso', () => {
  const base: ThemeZone = { id: 'cafe-chez-moi', name: ' Chez moi ', line: '', lat: 45.7597, lng: 4.8422, radiusKm: 3, head: 'toque', neck: 'flagscarf', flag: ['#ff0000', '#00ff00', '#0000ff'], hand: 'cup' };
  it('nettoie : préfixe, phrase par défaut, position arrondie, couleurs valides', () => {
    const c = cleanTheme(base)!;
    expect(c.id).toBe('my-cafe-chez-moi'); expect(c.name).toBe('Chez moi'); expect(c.line).toBe('Chez moi !'); expect(c.lat).toBe(45.76); expect(c.custom).toBe(true);
    expect(cleanTheme({ ...base, flag: ['rouge', '#fff', '#000'] })!.flag).toBeUndefined();
    expect(cleanTheme({ ...base, name: '  ' })).toBeNull();
  });
  it('sans position valide, le thème reste manuel (jamais choisi automatiquement)', () => {
    const c = cleanTheme({ ...base, lat: NaN })!; expect(c.radiusKm).toBe(0);
    expect(zoneFor(45.76, 4.84, [c])).toBeNull();
  });
  it('un thème perso avec position est trouvé, le plus petit rayon gagne', () => {
    const c = cleanTheme(base)!;
    expect(zoneFor(45.76, 4.84, [c])?.id).toBe('my-cafe-chez-moi'); expect(zoneById('my-cafe-chez-moi', [c])?.name).toBe('Chez moi');
  });
});
