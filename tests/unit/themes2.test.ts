import { describe, expect, it } from 'vitest';
import { autoTheme, cleanTheme, conditionsMet, partOf, seasonOf, ZONE_PRESETS, type ThemeZone } from '../../src/domain/geotheme';
import { resolveLook } from '../../src/domain/wardrobe';

const T = (p: Partial<ThemeZone>): ThemeZone => ({ id: 'my-a', name: 'A', line: 'a', lat: 0, lng: 0, radiusKm: 0, custom: true, ...p });
const d = (iso: string) => new Date(iso);

describe('conditions de thème', () => {
  it('saison, moment, météo et période (qui enjambe le nouvel an)', () => {
    expect(seasonOf(d('2026-07-10T12:00:00'))).toBe('ete'); expect(partOf(d('2026-07-10T20:00:00'))).toBe('soir');
    expect(conditionsMet({ weather: 'rain' }, d('2026-01-01T10:00:00'), { tempC: 8, rain: true, snow: false })).toBe(true);
    expect(conditionsMet({ weather: 'rain' }, d('2026-01-01T10:00:00'))).toBe(false); // météo inconnue : rien d'inventé
    expect(conditionsMet({ weather: 'hot' }, d('2026-07-01T10:00:00'), { tempC: 27, rain: false, snow: false })).toBe(false);
    expect(conditionsMet({ weather: 'cold' }, d('2026-01-01T10:00:00'), { tempC: 2, rain: false, snow: false })).toBe(true);
    const c = { from: '12-20', to: '01-05' };
    expect(conditionsMet(c, d('2026-12-25T10:00:00'))).toBe(true); expect(conditionsMet(c, d('2027-01-03T10:00:00'))).toBe(true); expect(conditionsMet(c, d('2026-06-01T10:00:00'))).toBe(false);
    expect(conditionsMet({ season: 'ete', part: 'soir' }, d('2026-07-10T10:00:00'))).toBe(false);
  });
  it('thème automatique : zone ET conditions ; un thème manuel n’est jamais choisi', () => {
    const paris = T({ id: 'my-p', lat: 48.86, lng: 2.35, radiusKm: 5, cond: { part: 'soir' } });
    const pos = { lat: 48.861, lon: 2.351 };
    expect(autoTheme(pos, [paris], d('2026-07-10T20:00:00'))?.id).toBe('my-p');
    expect(autoTheme(pos, [paris], d('2026-07-10T09:00:00'))).toBeNull();
    expect(autoTheme({ lat: 45.76, lon: 4.84 }, [paris], d('2026-07-10T20:00:00'))).toBeNull();
    expect(autoTheme(undefined, [paris], d('2026-07-10T20:00:00'))).toBeNull();
    expect(autoTheme(pos, [T({})], d('2026-07-10T20:00:00'))).toBeNull();
    expect(autoTheme(undefined, [T({ cond: { season: 'ete' } })], d('2026-07-10T20:00:00'))?.id).toBe('my-a');
  });
  it('la zone la plus petite l’emporte ; les conditions invalides sont nettoyées', () => {
    const big = T({ id: 'my-b', lat: 48.86, lng: 2.35, radiusKm: 100 }), small = T({ id: 'my-s', lat: 48.86, lng: 2.35, radiusKm: 5 });
    expect(autoTheme({ lat: 48.86, lon: 2.35 }, [big, small], new Date())?.id).toBe('my-s');
    expect(cleanTheme(T({ cond: { weather: 'x' as never, from: '13-40', to: '01-01' } }))!.cond).toBeUndefined();
    expect(cleanTheme(T({ cond: { part: 'soir', from: '07-01', to: '08-31' } }))!.cond).toEqual({ part: 'soir', from: '07-01', to: '08-31' });
  });
  it('catalogue : identifiants uniques, rayons plausibles', () => {
    expect(new Set(ZONE_PRESETS.map((z) => z.id)).size).toBe(ZONE_PRESETS.length);
    for (const z of ZONE_PRESETS) { expect(z.radiusKm).toBeGreaterThan(0); expect(z.radiusKm).toBeLessThanOrEqual(500); }
  });
});

describe('priorité fête > thème perso > météo > saison', () => {
  const mine = T({ id: 'my-x', head: 'toque', hand: 'cup' });
  it('une fête garde sa tête même avec un thème automatique', () => {
    expect(resolveLook(['santa', 'scarfR'], {}, [], mine).costume[0]).toBe('santa');
  });
  it('le thème perso passe devant la météo et la saison', () => {
    expect(resolveLook(['gat', 'umbrella'], {}, [], mine).costume).toEqual(['toque', 'cup']);
    expect(resolveLook(['beanie', 'scarfB'], {}, [], mine).costume).toEqual(['toque', 'cup']);
    expect(resolveLook(['flowers'], { geo: 'my-x' }, [mine]).costume).toEqual(['toque', 'cup']);
  });
  it('sans thème, la météo et la saison habillent comme avant', () => {
    expect(resolveLook(['gat', 'umbrella'], {}).costume).toEqual(['gat', 'umbrella']);
    expect(resolveLook(['beanie', 'scarfB'], {}).costume).toEqual(['beanie', 'scarfB']);
  });
});
