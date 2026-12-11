// Dates de fêtes calculées sur l'appareil, hors ligne (CLAUDE.md §2.7).
export const DAY = 86_400_000;

/** Dimanche de Pâques (algorithme de Meeus/Jones/Butcher). month = 0..11 */
export function easterSunday(year: number): Date {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month, day);
}

/** n-ième jour de semaine d'un mois. wd: 0=lundi..6=dimanche ; nth 1..4, 5 = dernier. */
export function nthWeekday(year: number, month: number, wd: number, nth: number): Date {
  const toJs = (w: number) => (w + 1) % 7; // lundi=0 → JS 1
  if (nth >= 5) {
    const last = new Date(year, month + 1, 0);
    const diff = (last.getDay() - toJs(wd) + 7) % 7;
    return new Date(year, month, last.getDate() - diff);
  }
  const first = new Date(year, month, 1);
  const diff = (toJs(wd) - first.getDay() + 7) % 7;
  return new Date(year, month, 1 + diff + (nth - 1) * 7);
}

export const blackFriday = (year: number) => nthWeekday(year, 10, 4, 5);

const dayStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (a: Date, b: Date) => Math.round((dayStart(b).getTime() - dayStart(a).getTime()) / DAY);

/** Date hégirienne (Umm al-Qura) : mois 1..12 */
export function islamicParts(date: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(date);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  return { y: get('year'), m: get('month'), d: get('day') };
}

/** Ramadan : mois 9. offset = décalage manuel en jours (observation locale). */
export function isRamadan(date: Date, offset = 0): boolean {
  return islamicParts(new Date(date.getTime() - offset * DAY)).m === 9;
}
export function ramadanDay(date: Date, offset = 0): number {
  return islamicParts(new Date(date.getTime() - offset * DAY)).d;
}
/** Aïd al-Fitr : 1er au 3 chawwal (mois 10), avec décalage manuel. */
export function eidIn(date: Date, offset = 0): { active: boolean; daysUntil: number } {
  const shifted = new Date(date.getTime() - offset * DAY);
  const p = islamicParts(shifted);
  if (p.m === 10 && p.d <= 3) return { active: true, daysUntil: 0 };
  if (p.m === 9 && p.d >= 27) return { active: true, daysUntil: 30 - p.d + 1 };
  return { active: false, daysUntil: 99 };
}

export type FeteKey = 'anniv' | 'noel' | 'valentin' | 'paques' | 'halloween' | 'black' | 'scolaires' | 'ramadan' | 'aid';

export interface ActiveFete { key: FeteKey; daysUntil: number; label?: string }

/** Fêtes actives à une date. `lead` = fenêtre en jours avant la fête. */
export function activeFetes(date: Date, opts: { birthdays: { d: number; m: number }[]; ramadanOffset: number; eidOffset: number; enabled?: Partial<Record<FeteKey, boolean>> }): ActiveFete[] {
  const y = date.getFullYear();
  const on = (k: FeteKey) => opts.enabled?.[k] !== false;
  const out: ActiveFete[] = [];
  const near = (target: Date, lead: number, after = 0) => { const n = daysBetween(date, target); return n <= lead && n >= -after ? n : null; };
  if (on('anniv')) for (const b of opts.birthdays) { const n = near(new Date(y, b.m, b.d), 0, 0); if (n !== null) out.push({ key: 'anniv', daysUntil: 0 }); }
  if (on('noel')) { const n = near(new Date(y, 11, 25), 14, 1); if (n !== null) out.push({ key: 'noel', daysUntil: n }); }
  if (on('valentin')) { const n = near(new Date(y, 1, 14), 3, 0); if (n !== null) out.push({ key: 'valentin', daysUntil: n }); }
  if (on('paques')) { const n = near(easterSunday(y), 3, 1); if (n !== null) out.push({ key: 'paques', daysUntil: n }); }
  if (on('halloween')) { const n = near(new Date(y, 9, 31), 3, 0); if (n !== null) out.push({ key: 'halloween', daysUntil: n }); }
  if (on('black')) { const n = near(blackFriday(y), 2, 0); if (n !== null) out.push({ key: 'black', daysUntil: n }); }
  if (on('ramadan') && isRamadan(date, opts.ramadanOffset)) out.push({ key: 'ramadan', daysUntil: 0, label: `Ramadan · jour ${ramadanDay(date, opts.ramadanOffset)}` });
  if (on('aid')) { const e = eidIn(date, opts.eidOffset); if (e.active && !(on('ramadan') && isRamadan(date, opts.ramadanOffset) && e.daysUntil > 3)) out.push({ key: 'aid', daysUntil: e.daysUntil }); }
  return out;
}

import type { CustomFete } from './types';

/** Une fête personnalisée est-elle active ce jour-là ? daysUntil = jours avant la date (0 le jour même). */
export function customFeteState(f: CustomFete, date: Date): { active: boolean; daysUntil: number } {
  if (!f.enabled) return { active: false, daysUntil: 0 };
  const y = date.getFullYear();
  if (f.kind === 'range') {
    for (const yy of [y - 1, y]) {
      const s = new Date(yy, f.month, f.day);
      let e = new Date(yy, f.endMonth ?? f.month, f.endDay ?? f.day);
      if (e < s) e = new Date(yy + 1, e.getMonth(), e.getDate());
      const n = daysBetween(date, s);
      if (n <= f.lead && daysBetween(date, e) >= 0) return { active: true, daysUntil: Math.max(0, n) };
    }
    return { active: false, daysUntil: 0 };
  }
  const target = f.kind === 'weekday' ? nthWeekday(y, f.month, f.weekday ?? 0, f.nth ?? 1) : new Date(y, f.month, f.day);
  const n = daysBetween(date, target);
  return n <= f.lead && n >= 0 ? { active: true, daysUntil: n } : { active: false, daysUntil: 0 };
}

export function season(date: Date): 'printemps' | 'ete' | 'automne' | 'hiver' {
  const m = date.getMonth();
  if (m >= 2 && m <= 4) return 'printemps';
  if (m >= 5 && m <= 7) return 'ete';
  if (m >= 8 && m <= 10) return 'automne';
  return 'hiver';
}
