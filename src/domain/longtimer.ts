/** Minuteurs longs (cold brew…) : on garde l'heure de fin, pas un décompte en mémoire, donc ils survivent à la fermeture de l'app. */
export interface LongTimer { id: string; name: string; startAt: number; durationMs: number }

export const startTimer = (name: string, hours: number, now: number): LongTimer => ({ id: `${now}-${Math.random().toString(36).slice(2, 6)}`, name, startAt: now, durationMs: Math.round(hours * 3_600_000) });
export const remainingMs = (t: LongTimer, now: number) => Math.max(0, t.startAt + t.durationMs - now);
export const isReady = (t: LongTimer, now: number) => remainingMs(t, now) === 0;

/** « 11 h 42 », « 8 min », « moins d'une minute ». */
export function fmtRemaining(ms: number): string {
  if (ms <= 0) return 'prêt';
  if (ms < 60_000) return 'moins d’une minute';
  const min = Math.ceil(ms / 60_000);
  if (min < 60) return `${min} min`;
  return `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, '0')}`;
}
