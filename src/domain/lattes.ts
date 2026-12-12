import type { Entry, Syrup } from './types';

export interface LatteStats { count: number; icedShare: number; syrup?: string; milk?: string; lastRating?: number; lastAt?: number }

/** Vue « Lattes » : seulement des faits mesurés sur les lattes notés (un latte = une boisson). Rien en dessous de 3 lattes. */
export function latteStats(entries: Entry[], syrups: Syrup[]): LatteStats | null {
  const l = entries.filter((e) => e.cat === 'latte' && !e.guest).sort((a, b) => b.at - a.at);
  if (l.length < 3) return null;
  // « Habituel » seulement si la valeur couvre au moins la moitié des lattes et revient au moins deux fois.
  const habitual = (xs: (string | undefined)[], n: number) => { const m = new Map<string, number>(); for (const x of xs) if (x) m.set(x, (m.get(x) ?? 0) + 1); const t = [...m.entries()].sort((a, b) => b[1] - a[1])[0]; return t && t[1] >= 2 && t[1] * 2 >= n ? t[0] : undefined; };
  const names = new Map(syrups.map((s) => [s.id, s.name]));
  return {
    count: l.length,
    icedShare: Math.round((l.filter((e) => e.iced).length / l.length) * 100),
    syrup: habitual(l.map((e) => (e.syrupId !== undefined ? names.get(e.syrupId) : undefined)), l.length),
    milk: habitual(l.map((e) => e.milkType), l.length),
    lastRating: l.find((e) => e.rating)?.rating,
    lastAt: l[0].at
  };
}
