import { describe, expect, it } from 'vitest';
import { centerView, panCenter, viewToCoord, worldPx, worldToCoord } from '../../src/domain/tiles';
import { addFav, favKind, normalizeFavs, removeFav, setFavKind } from '../../src/domain/favplaces';
import { buildPlaceItems, coordFor, withCoord, withoutCoord } from '../../src/domain/places';
import { makeLimiter, nominatimUrl, parseNominatim, waitMs } from '../../src/domain/nominatim';
import { sanitizeKv } from '../../src/domain/kvsafe';

describe('projection inverse', () => {
  it('aller-retour avec worldPx à plusieurs zooms', () => {
    for (const [lat, lng, z] of [[48.8566, 2.3522, 10], [-33.86, 151.21, 14], [37.5665, 126.978, 17], [0, 0, 3], [64.1, -21.9, 12]] as const) {
      const p = worldPx(lat, lng, z); const [la, lo] = worldToCoord(p.x, p.y, z);
      expect(la).toBeCloseTo(lat, 6); expect(lo).toBeCloseTo(lng, 6);
    }
  });
  it('toucher le centre de la vue rend le centre (à 100 m près)', () => {
    const v = centerView([48.8584, 2.2945], 15, 330, 220);
    const c = viewToCoord(v, 165, 110); expect(c[0]).toBeCloseTo(48.858, 2); expect(c[1]).toBeCloseTo(2.295, 2);
    expect(v.tiles.length).toBeGreaterThan(0);
  });
  it('un point décalé de la vue donne le bon décalage et panCenter déplace le centre', () => {
    const v = centerView([48.8584, 2.2945], 15, 330, 220);
    const right = viewToCoord(v, 265, 110); expect(right[1]).toBeGreaterThan(2.2945);
    const moved = panCenter([48.8584, 2.2945], 15, 100, 0); expect(moved[1]).toBeCloseTo(right[1], 2);
  });
});

describe('adresses préférées : type et casse', () => {
  it('ancienne donnée sans type = café, rien n’est perdu', () => {
    const l = normalizeFavs([{ name: 'Tanat', city: 'Paris' }, { name: ' tanat ' }, { name: 'X', kind: 'bidon' }, null, { name: '' }]);
    expect(l).toEqual([{ name: 'Tanat', city: 'Paris', kind: 'cafe' }, { name: 'X', city: undefined, kind: 'cafe' }]);
    expect(favKind({ name: 'a', kind: 'roaster' })).toBe('roaster');
  });
  it('type à l’ajout, changement de type et retrait sans tenir compte de la casse', () => {
    let l = addFav([], 'Terres de Café', 'Paris', 'roaster'); l = addFav(l, 'terres de café', undefined, 'shop');
    expect(l).toHaveLength(1); expect(l[0].kind).toBe('roaster');
    l = setFavKind(l, 'TERRES DE CAFÉ', 'shop'); expect(l[0].kind).toBe('shop');
    expect(removeFav(l, 'terres de café')).toEqual([]);
  });
});

describe('lieux : un point par lieu', () => {
  it('chaque lieu reçoit sa propre position, la casse est ignorée', () => {
    let c = withCoord({}, 'Café A', [1, 1]); c = withCoord(c, 'Terres de Café', [2, 2]);
    expect(coordFor(c, 'Café A')).toEqual([1, 1]); expect(coordFor(c, 'terres de café')).toEqual([2, 2]);
    c = withCoord(c, 'café a', [3, 3]); expect(Object.keys(c)).toHaveLength(2); expect(coordFor(c, 'Café A')).toEqual([3, 3]);
    expect(coordFor(withoutCoord(c, 'CAFÉ A'), 'Café A')).toBeUndefined();
  });
  it('fusionne visites, favoris et torréfacteurs, favoris sans visite sur la carte', () => {
    const items = buildPlaceItems([{ name: 'Joon', visits: 3, last: 5, usual: 'Latte', drinks: {} }], [{ name: 'joon', kind: 'cafe' }, { name: 'Nomad', kind: 'shop' }], ['Terres de Café', 'nomad'], { Nomad: [4, 4], 'terres de café': [5, 5] });
    expect(items.map((i) => i.name)).toEqual(['joon', 'Nomad', 'Terres de Café']);
    const by = Object.fromEntries(items.map((i) => [i.key, i]));
    expect(by['terres de café'].kind).toBe('roaster'); expect(by['terres de café'].coord).toEqual([5, 5]);
    expect(by['nomad'].kind).toBe('shop'); expect(by['nomad'].coord).toEqual([4, 4]); expect(by['joon'].coord).toBeUndefined();
  });
});

describe('Nominatim', () => {
  it('URL : texte encodé, rien d’autre, refus des requêtes trop courtes', () => {
    const u = new URL(nominatimUrl('  Tour Eiffel   Paris ')!);
    expect(u.host).toBe('nominatim.openstreetmap.org'); expect(u.searchParams.get('q')).toBe('Tour Eiffel Paris');
    expect([...u.searchParams.keys()].sort()).toEqual(['accept-language', 'format', 'limit', 'q']);
    expect(nominatimUrl('ab')).toBeNull();
  });
  it('limiteur : au plus une requête par seconde', () => {
    expect(waitMs(null, 0)).toBe(0); expect(waitMs(1000, 1500)).toBeGreaterThan(0); expect(waitMs(1000, 5000)).toBe(0);
    const l = makeLimiter(1000); expect(l.take(0)).toBe(0); expect(l.take(100)).toBe(900); expect(l.take(100)).toBe(1900);
  });
  it('lit une réponse factice, ignore les entrées invalides, arrondit', () => {
    const r = parseNominatim([{ lat: '48.85837', lon: '2.29448', name: 'Tour Eiffel', display_name: 'Tour Eiffel, Paris, France' }, { lat: 'x', lon: '1' }, { lat: '95', lon: '1', name: 'Z' }, { lat: '1', lon: '2', display_name: 'Bar, Rue' }, 3]);
    expect(r).toHaveLength(2); expect(r[0].coord).toEqual([48.858, 2.294]); expect(r[1].name).toBe('Bar');
    expect(parseNominatim({ a: 1 })).toEqual([]);
  });
  it('un fichier de sauvegarde n’active jamais la recherche en ligne', () => {
    const out = sanitizeKv([{ key: 'geosearch', value: true }, { key: 'maponline', value: true }, { key: 'autocostumes', value: false }]);
    expect(out).toEqual([{ key: 'geosearch', value: false }, { key: 'maponline', value: false }, { key: 'autocostumes', value: false }]);
  });
});
