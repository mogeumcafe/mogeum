import type { Entry } from './types';

const DAY = 86_400_000;
const startOfDay = (t: number) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** « Hier matin, 8 h 40 » : repère humain d'une préparation passée. */
export function whenLabel(at: number, nowMs: number, locale = 'fr'): string {
  const days = Math.round((startOfDay(nowMs) - startOfDay(at)) / DAY);
  const d = new Date(at); const h = d.getHours();
  const part = h < 12 ? 'matin' : h < 18 ? 'après-midi' : 'soir';
  const time = `${h} h ${String(d.getMinutes()).padStart(2, '0')}`;
  const day = days <= 0 ? 'Aujourd’hui' : days === 1 ? 'Hier' : days < 7 ? d.toLocaleDateString(locale, { weekday: 'long' }).replace(/^./, (c) => c.toUpperCase()) : d.toLocaleDateString(locale, { day: 'numeric', month: 'long' });
  return `${day} ${part}, ${time}`;
}

/** Dernière boisson faite à la maison (hors invités) : sert à « Refaire » et au point de départ de « Juste noter ». */
export function lastHomeEntry(entries: Entry[]): Entry | undefined {
  let best: Entry | undefined;
  for (const e of entries) if (e.where === 'home' && !e.guest && (!best || e.at > best.at)) best = e;
  return best;
}
