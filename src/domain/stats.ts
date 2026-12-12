import type { Cat, Entry, Where } from './types';
import type { Bean } from './types';

export const DAY_MS = 86_400_000;
export type Period = 'week' | 'month' | 'year';
export type WhereFilter = 'all' | Where;

const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** Lundi de la semaine contenant t. */
export const startOfWeek = (t: number) => { const d = new Date(startOfDay(t)); const wd = (d.getDay() + 6) % 7; return d.getTime() - wd * DAY_MS; };

export interface Bucket { label: string; full: string; from: number; to: number; home: number; out: number; entries: Entry[] }

export function filterEntries(entries: Entry[], opts: { where?: WhereFilter; cat?: Cat | null }) {
  return entries.filter((e) => (!opts.where || opts.where === 'all' || e.where === opts.where) && (!opts.cat || e.cat === opts.cat));
}

const WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const WDF = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const MO = ['J', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];
const MOF = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

/** Découpe les entrées en barres : 7 jours, 4 semaines ou 12 mois, se terminant à `now`. */
export function buckets(entries: Entry[], period: Period, now: number): Bucket[] {
  const out: Bucket[] = [];
  const mk = (label: string, full: string, from: number, to: number): Bucket => {
    const es = entries.filter((e) => e.at >= from && e.at < to);
    return { label, full, from, to, home: es.filter((e) => e.where === 'home').length, out: es.filter((e) => e.where === 'out').length, entries: es };
  };
  if (period === 'week') {
    const ws = startOfWeek(now);
    for (let i = 0; i < 7; i++) {
      const from = ws + i * DAY_MS, d = new Date(from);
      out.push(mk(WD[i], `${WDF[i]} ${d.getDate()} ${MOF[d.getMonth()].toLowerCase()}`, from, from + DAY_MS));
    }
  } else if (period === 'month') {
    const ws = startOfWeek(now);
    for (let i = 3; i >= 0; i--) {
      const from = ws - i * 7 * DAY_MS;
      out.push(mk(`S${isoWeek(from)}`, `Semaine ${isoWeek(from)}${i === 0 ? ' (en cours)' : ''}`, from, from + 7 * DAY_MS));
    }
  } else {
    const nd = new Date(now);
    for (let m = 0; m < 12; m++) {
      const from = new Date(nd.getFullYear(), m, 1).getTime(), to = new Date(nd.getFullYear(), m + 1, 1).getTime();
      out.push(mk(MO[m], MOF[m], from, to));
    }
  }
  return out;
}

export function isoWeek(t: number): number {
  const d = new Date(startOfDay(t)); d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7));
  const w1 = new Date(d.getFullYear(), 0, 4);
  return 1 + Math.round(((d.getTime() - w1.getTime()) / DAY_MS - 3 + ((w1.getDay() + 6) % 7)) / 7);
}

export interface Summary { total: number; byCat: Record<Cat, number>; home: number; out: number; latteShare: number; gramsHome: number }
export function summarize(entries: Entry[]): Summary {
  const byCat: Record<Cat, number> = { latte: 0, espresso: 0, filtre: 0, autre: 0 };
  let home = 0, out = 0, gramsHome = 0;
  for (const e of entries) { byCat[e.cat]++; if (e.where === 'home') { home++; if (e.cat !== 'autre') gramsHome += e.doseG ?? 0; } else out++; }
  const total = entries.length;
  return { total, byCat, home, out, latteShare: total ? Math.round((100 * byCat.latte) / total) : 0, gramsHome: Math.round(gramsHome) };
}

/** Un latte compte pour une seule boisson (CLAUDE.md §5) : on ne double jamais avec son shot. */
export const countDrinks = (entries: Entry[]) => entries.length;

/** Série hebdomadaire (n semaines) pour la courbe de tendance. */
export function weeklyTotals(entries: Entry[], now: number, weeks = 8): { week: number; total: number }[] {
  const ws = startOfWeek(now);
  return Array.from({ length: weeks }, (_, i) => {
    const from = ws - (weeks - 1 - i) * 7 * DAY_MS;
    return { week: isoWeek(from), total: entries.filter((e) => e.at >= from && e.at < from + 7 * DAY_MS).length };
  });
}

export interface Shot { at: number; doseG: number; yieldG: number; timeS?: number; grind?: number; ratio: number }

/** Shots maison d'un même café, du plus récent au plus ancien (valeurs réelles uniquement). */
export function shotsFor(entries: Entry[], beanId: number, limit = 6): Shot[] {
  return entries
    .filter((e) => e.where === 'home' && e.beanId === beanId && e.doseG != null && e.yieldG != null && (e.cat === 'espresso' || e.cat === 'latte'))
    .sort((a, b) => b.at - a.at).slice(0, limit)
    .map((e) => ({ at: e.at, doseG: e.doseG!, yieldG: e.yieldG!, timeS: e.timeS, grind: e.grind, ratio: Math.round((e.yieldG! / e.doseG!) * 10) / 10 }));
}

/** Une conclusion n'est permise qu'à partir de 3 essais ; sinon on montre seulement les valeurs. */
export const canConclude = (shots: Shot[]): boolean => shots.length >= 3;

/** Coût matière première des doses de café : prix ÷ poids × dose, seulement si prix et poids du sachet sont connus. */
export interface DoseCost { total: number; count: number; avg: number; skipped: number }
export function doseCost(entries: Entry[], beans: Bean[]): DoseCost {
  const byId = new Map(beans.map((b) => [b.id, b]));
  let total = 0, count = 0, skipped = 0;
  for (const e of entries) {
    if (!e.beanId || !e.doseG) continue;
    const b = byId.get(e.beanId);
    if (b && b.family !== 'cafe') continue; // le thé ne compte pas dans le coût des grains
    if (!b || !(b.price > 0) || !(b.weightG > 0)) { skipped++; continue; }
    total += (b.price / b.weightG) * e.doseG; count++;
  }
  return { total, count, avg: count ? total / count : 0, skipped };
}
