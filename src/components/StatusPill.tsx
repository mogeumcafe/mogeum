import { now } from '../state';
import { useKv } from '../db/kv';
import { experimental } from '../services/experimental';
import { fmtRemaining, isReady, remainingMs, type LongTimer } from '../domain/longtimer';

/** EXPÉRIMENTAL. Pilule en verre en haut de l'écran (tant que l'app est ouverte) : minuteurs en cours ou prêts. */
export function StatusPill() {
  const [timers] = useKv<LongTimer[]>('timers', []);
  if (!experimental.value.pill || timers.length === 0) return null;
  const t = now.value;
  const next = [...timers].sort((a, b) => remainingMs(a, t) - remainingMs(b, t))[0];
  const ready = isReady(next, t);
  return (
    <a class={`glass status-pill ${ready ? 'ready' : ''}`} href="#today" aria-label={`${next.name} : ${ready ? 'prêt' : fmtRemaining(remainingMs(next, t))}`}>
      <i aria-hidden="true" />{next.name} · {ready ? 'prêt' : fmtRemaining(remainingMs(next, t))}{timers.length > 1 ? ` (+${timers.length - 1})` : ''}
    </a>
  );
}
