import type { Entry } from './types';

export interface Place { name: string; visits: number; last: number; avgPrice?: number; usual: string; drinks: Record<string, number> }

/** Regroupe les boissons prises à l'extérieur par adresse. Le prix moyen n'existe que si des prix ont été saisis. */
export function groupPlaces(entries: Entry[]): Place[] {
  const m = new Map<string, { e: Entry[] }>();
  for (const e of entries) {
    if (e.where !== 'out' || !e.place) continue;
    (m.get(e.place) ?? m.set(e.place, { e: [] }).get(e.place)!).e.push(e);
  }
  return [...m.entries()].map(([name, { e }]) => {
    const drinks: Record<string, number> = {};
    for (const x of e) drinks[x.drink] = (drinks[x.drink] ?? 0) + 1;
    const priced = e.filter((x) => x.price != null);
    const usual = Object.entries(drinks).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];
    const visits = new Set(e.map((x, i) => x.visitId ?? `solo-${i}`)).size;
    return { name, visits, last: Math.max(...e.map((x) => x.at)), avgPrice: priced.length ? Math.round((priced.reduce((s, x) => s + x.price!, 0) / priced.length) * 100) / 100 : undefined, usual, drinks };
  }).sort((a, b) => b.visits - a.visits || b.last - a.last);
}
