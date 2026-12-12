import type { Bean, Entry } from './types';
import { doseCost } from './stats';

/** Wrapped du mois : uniquement des chiffres réels de ton carnet (hors invités). Rien n'est inventé, rien ne s'affiche sans données. */
export interface Wrapped {
  monthLabel: string; total: number; daysActive: number; home: number; out: number;
  topDrink?: { name: string; count: number }; topPlace?: { name: string; count: number };
  gramsHome: number; cost?: { total: number; avg: number }; avgRating?: number; ratedCount: number;
  best?: { drink: string; rating: number; place?: string }; busiestDay?: { label: string; count: number };
}

const top = (xs: string[]) => { const m = new Map<string, number>(); for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); const a = [...m.entries()].sort((p, q) => q[1] - p[1] || p[0].localeCompare(q[0]))[0]; return a ? { name: a[0], count: a[1] } : undefined; };

export function monthWrapped(entries: Entry[], beans: Bean[], now: number, locale = 'fr-FR'): Wrapped | null {
  const d = new Date(now); const from = new Date(d.getFullYear(), d.getMonth(), 1).getTime(), to = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();
  const es = entries.filter((e) => !e.guest && e.at >= from && e.at < to);
  if (!es.length) return null;
  const days = new Map<string, number>();
  for (const e of es) { const k = new Date(e.at).toDateString(); days.set(k, (days.get(k) ?? 0) + 1); }
  const busiest = [...days.entries()].sort((a, b) => b[1] - a[1] || new Date(a[0]).getTime() - new Date(b[0]).getTime())[0];
  const rated = es.filter((e) => e.rating != null);
  const best = [...rated].sort((a, b) => b.rating! - a.rating! || b.at - a.at)[0];
  const cost = doseCost(es.filter((e) => e.where === 'home'), beans);
  return {
    monthLabel: d.toLocaleDateString(locale, { month: 'long', year: 'numeric' }), total: es.length, daysActive: days.size,
    home: es.filter((e) => e.where === 'home').length, out: es.filter((e) => e.where === 'out').length,
    topDrink: top(es.map((e) => e.drink)), topPlace: top(es.filter((e) => e.where === 'out' && e.place).map((e) => e.place!)),
    gramsHome: Math.round(es.filter((e) => e.where === 'home' && e.cat !== 'autre').reduce((s, e) => s + (e.doseG ?? 0), 0)),
    cost: cost.count ? { total: cost.total, avg: cost.avg } : undefined,
    avgRating: rated.length ? Math.round((rated.reduce((s, e) => s + e.rating!, 0) / rated.length) * 10) / 10 : undefined, ratedCount: rated.length,
    best: best ? { drink: best.drink, rating: best.rating!, place: best.place } : undefined,
    busiestDay: busiest ? { label: new Date(busiest[0]).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' }), count: busiest[1] } : undefined
  };
}
