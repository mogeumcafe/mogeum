import type { Bean, Entry } from './types';

/** Moyenne lissée (a priori 3,5 pesant 2 notes) : une seule note à 5 ne bat pas 40 visites à 4,6. */
export const smoothed = (avg: number | undefined, n: number) => (n === 0 || avg === undefined ? 0 : (avg * n + 3.5 * 2) / (n + 2));
const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : undefined);

export interface PlaceItem { label: string; kind: 'drink' | 'pastry'; count: number; avgRating?: number; last: number }
export interface PlaceRank { place: string; visits: number; avgRating?: number; ratedCount: number; last: number; items: PlaceItem[] }

/**
 * Classement des adresses : par lieu, chaque boisson et chaque pâtisserie avec le nombre de fois et la note moyenne.
 * Les répétitions sont regroupées ; les invités ne comptent pas. Une pâtisserie n'a pas de note propre.
 */
export function rankPlaces(entries: Entry[]): PlaceRank[] {
  const by = new Map<string, Entry[]>();
  for (const e of entries) if (e.where === 'out' && e.place && !e.guest) (by.get(e.place) ?? by.set(e.place, []).get(e.place)!).push(e);
  return [...by.entries()].map(([place, es]) => {
    const items = new Map<string, { kind: 'drink' | 'pastry'; es: Entry[] }>();
    for (const e of es) {
      const k = 'd:' + e.drink; (items.get(k) ?? items.set(k, { kind: 'drink', es: [] }).get(k)!).es.push(e);
      if (e.pastry) { const kp = 'p:' + e.pastry; (items.get(kp) ?? items.set(kp, { kind: 'pastry', es: [] }).get(kp)!).es.push(e); }
    }
    const list: PlaceItem[] = [...items.entries()].map(([k, v]) => ({
      label: k.slice(2), kind: v.kind, count: v.es.length,
      avgRating: v.kind === 'drink' ? avg(v.es.map((e) => e.rating).filter((r): r is number => r != null)) : undefined,
      last: Math.max(...v.es.map((e) => e.at))
    })).sort((a, b) => (b.avgRating ?? 0) - (a.avgRating ?? 0) || b.count - a.count || b.last - a.last);
    return {
      place, visits: new Set(es.map((e, i) => e.visitId ?? `s${i}`)).size,
      avgRating: avg(es.map((e) => e.rating).filter((r): r is number => r != null)), ratedCount: es.filter((e) => e.rating != null).length, last: Math.max(...es.map((e) => e.at)), items: list
    };
  }).sort((a, b) => smoothed(b.avgRating, b.ratedCount) - smoothed(a.avgRating, a.ratedCount) || b.visits - a.visits);
}

export interface BeanRank { bean: Bean; count: number; ratedCount: number; avgRating?: number; gramsUsed: number; last?: number; archived: boolean }

/** Sachets : actifs, finis ou archivés, avec le nombre de boissons, la note moyenne et les grammes consommés. */
export function rankBeans(entries: Entry[], beans: Bean[]): BeanRank[] {
  return beans.filter((b) => b.family === 'cafe').map((bean) => {
    const es = entries.filter((e) => e.beanId === bean.id);
    return {
      bean, count: es.length, ratedCount: es.filter((e) => e.rating != null).length, avgRating: avg(es.map((e) => e.rating).filter((r): r is number => r != null)),
      gramsUsed: es.reduce((s, e) => s + (e.doseG ?? 0), 0), last: es.length ? Math.max(...es.map((e) => e.at)) : undefined,
      archived: !!bean.archived || bean.remainingG <= 0
    };
  }).sort((a, b) => smoothed(b.avgRating, b.ratedCount) - smoothed(a.avgRating, a.ratedCount) || b.count - a.count);
}
