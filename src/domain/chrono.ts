export const fmtChrono = (ms: number): string => {
  const t = Math.floor(ms / 100);
  const m = Math.floor(t / 600), s = Math.floor((t % 600) / 10), d = t % 10;
  return m > 0 ? `${m}:${String(s).padStart(2, '0')}.${d}` : `${s}.${d}`;
};

/** Constat factuel sur le temps d'extraction d'un espresso (repère indicatif 25–30 s). */
export function timeVerdict(sec: number): { kind: 'wait' | 'ok' | 'long'; label: string } {
  if (sec < 25) return { kind: 'wait', label: 'En cours…' };
  if (sec <= 30) return { kind: 'ok', label: 'Dans la cible (25 – 30 s)' };
  return { kind: 'long', label: 'Au-delà de 30 s' };
}
