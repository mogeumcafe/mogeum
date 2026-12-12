import { useEffect } from 'preact/hooks';
import { now } from '../../state';
import { useKv } from '../../db/kv';
import { fmtRemaining, isReady, remainingMs, type LongTimer } from '../../domain/longtimer';
import { LemurFace } from '../../components/Lemur';
import { signal } from '../../components/signal';

/** Minuteurs en cours (cold brew…). L'app ne peut pas sonner fermée sur iPhone : le temps restant se voit à l'ouverture. */
export function LongTimers() {
  const [timers, setTimers] = useKv<LongTimer[]>('timers', []);
  const t = now.value;
  const readyIds = timers.filter((x) => isReady(x, t)).map((x) => x.id).join(',');
  useEffect(() => { if (readyIds && !sessionStorage.getItem('mogeum-ready-' + readyIds)) { sessionStorage.setItem('mogeum-ready-' + readyIds, '1'); signal(); } }, [readyIds]);
  if (!timers.length) return null;
  return (
    <section class="block">
      <div class="block-head"><h2>Minuteurs</h2></div>
      {timers.map((x) => {
        const ready = isReady(x, t);
        return (
          <div class="watch-row"><LemurFace mood={ready ? 'happy' : 'ok'} />
            <span class="grow"><b>{x.name}</b><span class="small" style={`color:${ready ? 'var(--fil-t)' : 'var(--sub)'}`}>{ready ? 'Prêt : à filtrer et servir' : `Encore ${fmtRemaining(remainingMs(x, t))}`}</span></span>
            <button class="btn btn-secondary small-btn" onClick={() => setTimers(timers.filter((y) => y.id !== x.id))}>{ready ? 'Fait' : 'Arrêter'}</button></div>
        );
      })}
    </section>
  );
}
