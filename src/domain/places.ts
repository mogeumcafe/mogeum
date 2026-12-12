import type { Entry } from './types';

export interface Place { name: string; visits: number; last: number; avgPrice?: number; usual: string; drinks: Record<string, number> }

/** Regroupe les boissons prises à l'extérieur par adresse. Le prix moyen n'existe que si des prix ont été saisis. */
export function groupPlaces(entries: Entry[]): Place[] {
  // Regroupement insensible à la casse et aux espaces : « Café X » et « café x » sont un seul lieu.
  const m = new Map<string, { name: string; e: Entry[] }>();
  for (const e of entries) {
    if (e.where !== 'out' || !e.place) continue;
    const k = e.place.trim().replace(/\s+/g, ' ').toLowerCase();
    (m.get(k) ?? m.set(k, { name: e.place.trim(), e: [] }).get(k)!).e.push(e);
  }
  return [...m.values()].map(({ name, e }) => {
    const drinks: Record<string, number> = {};
    for (const x of e) drinks[x.drink] = (drinks[x.drink] ?? 0) + 1;
    const priced = e.filter((x) => x.price != null);
    const usual = Object.entries(drinks).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    const visits = new Set(e.map((x, i) => x.visitId ?? `solo-${i}`)).size;
    return { name, visits, last: Math.max(...e.map((x) => x.at)), avgPrice: priced.length ? Math.round((priced.reduce((s, x) => s + x.price!, 0) / priced.length) * 100) / 100 : undefined, usual, drinks };
  }).sort((a, b) => b.visits - a.visits || b.last - a.last);
}

// ---- Liste unifiée : visites, favoris et torréfacteurs des sachets ----
import { favKind, normalizeFavs, placeKey, type FavPlace, type PlaceKind } from './favplaces';
import type { Coord } from './map';

export type CoordMap = Record<string, Coord>;

/** Position d'un lieu, quelle que soit la casse de la clé enregistrée (anciennes données comprises). Chaque lieu a SON point. */
export function coordFor(coords: CoordMap, name: string): Coord | undefined {
  const k = placeKey(name);
  if (coords[name]) return coords[name];
  const hit = Object.keys(coords).find((x) => placeKey(x) === k);
  return hit ? coords[hit] : undefined;
}
/** Enregistre la position d'un seul lieu ; les clés qui ne diffèrent que par la casse sont fusionnées. */
export function withCoord(coords: CoordMap, name: string, c: Coord): CoordMap {
  const k = placeKey(name);
  const out: CoordMap = {};
  for (const [x, v] of Object.entries(coords)) if (placeKey(x) !== k) out[x] = v;
  out[name.trim()] = c;
  return out;
}
export function withoutCoord(coords: CoordMap, name: string): CoordMap {
  const k = placeKey(name); const out: CoordMap = {};
  for (const [x, v] of Object.entries(coords)) if (placeKey(x) !== k) out[x] = v;
  return out;
}

export interface PlaceItem { key: string; name: string; kind: PlaceKind; city?: string; fav: boolean; visits: number; last?: number; avgPrice?: number; usual?: string; coord?: Coord }

/** Fusionne lieux visités, favoris et torréfacteurs (sans casse) : un lieu = une ligne, avec sa position propre. */
export function buildPlaceItems(visited: Place[], favsRaw: unknown, roasters: string[], coords: CoordMap): PlaceItem[] {
  const favs: FavPlace[] = normalizeFavs(favsRaw);
  const m = new Map<string, PlaceItem>();
  const base = (name: string): PlaceItem => ({ key: placeKey(name), name: name.trim(), kind: 'cafe', fav: false, visits: 0, coord: coordFor(coords, name) });
  for (const r of roasters) { const k = placeKey(r); if (k && !m.has(k)) m.set(k, { ...base(r), kind: 'roaster' }); }
  for (const f of favs) { const k = placeKey(f.name); m.set(k, { ...(m.get(k) ?? base(f.name)), name: f.name, kind: favKind(f), city: f.city, fav: true }); }
  for (const p of visited) {
    const k = placeKey(p.name); const cur = m.get(k) ?? base(p.name);
    // Deux graphies d'un même lieu (casse différente) : les visites s'additionnent, le plus visité donne l'habituel.
    if (cur.visits > 0) { const big = p.visits > cur.visits; m.set(k, { ...cur, visits: cur.visits + p.visits, last: Math.max(cur.last ?? 0, p.last), avgPrice: big ? p.avgPrice ?? cur.avgPrice : cur.avgPrice ?? p.avgPrice, usual: big ? p.usual : cur.usual }); }
    else m.set(k, { ...cur, visits: p.visits, last: p.last, avgPrice: p.avgPrice, usual: p.usual });
  }
  return [...m.values()].sort((a, b) => b.visits - a.visits || (b.last ?? 0) - (a.last ?? 0) || a.name.localeCompare(b.name));
}
