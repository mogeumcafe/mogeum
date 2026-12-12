import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { cumulative, stepAt, type PourRecipe } from '../../data/pourover';
import { signal } from '../../components/signal';
import { useWakeLock } from '../../components/wakeLock';
import { useNowPlaying } from '../../services/nowplaying';
import { fmtClock } from '../../domain/nowplaying';
import { GesturePlayer } from '../../components/GestureAnim';
import { pourGuide } from '../../data/tutorials';
import { TutorialView } from '../prepare/Tutorial';

/** Plein écran, une action géante : eau cumulée en anneau, « + N g », chrono qui ne repart jamais à zéro. */
export function PourRunner({ r, onClose, onSave }: { r: PourRecipe; onClose: () => void; onSave?: () => Promise<void> }) {
  const [saved, setSaved] = useState(false);
  const [run, setRun] = useState(false);
  const [ms, setMs] = useState(0);
  const [guide, setGuide] = useState(false);
  useWakeLock(true);
  const t0 = useRef(0); const last = useRef(-1);
  useEffect(() => {
    if (!run) return;
    t0.current = performance.now() - ms;
    const id = setInterval(() => setMs(performance.now() - t0.current), 100);
    return () => clearInterval(id);
  }, [run]);
  const t = ms / 1000;
  useNowPlaying(run, r.name, fmtClock(Math.floor(t))); const cum = cumulative(r); const k = stepAt(r, t); const s = r.steps[k];
  useEffect(() => { if (run && k !== last.current) { if (last.current !== -1 || k > 0) signal(); last.current = k; } }, [k, run]);
  const done = t >= r.steps[r.steps.length - 1].atS + 90;
  const doneFired = useRef(false);
  useEffect(() => { if (run && done && !doneFired.current) { doneFired.current = true; signal(); } }, [run, done]);
  const target = cum[k]; const C = 2 * Math.PI * 70;
  const mm = Math.floor(t / 60), ss = Math.floor(t % 60);
  return createPortal(
    <div class="focus pour" role="dialog" aria-modal="true" aria-label={r.name}>
      <div class="muted small">{r.name} · {r.coffeeG} g de café · {r.waterG} g d’eau</div>
      <svg viewBox="0 0 180 180" width="240" height="240" style="transform:rotate(-90deg)" aria-hidden="true">
        <circle cx="90" cy="90" r="70" fill="none" stroke="var(--s2)" stroke-width="14" />
        <circle cx="90" cy="90" r="70" fill="none" stroke="var(--fil)" stroke-width="14" stroke-linecap="round" stroke-dasharray={`${C * (target / r.waterG)} ${C}`} style="transition:stroke-dasharray .4s" />
      </svg>
      <GesturePlayer key={k} kind={k === 0 ? 'center' : r.gesture} size={96} compact />
      <div class="hd huge">{run || ms > 0 ? `${mm}:${String(ss).padStart(2, '0')}` : 'Prêt'}</div>
      <div class="big-add hd" aria-live="polite">+ {s.addG} g</div>
      <div class="muted">jusqu’à <b>{target} g</b> · {s.label}</div>
      {s.note && <div class="muted small">{s.note}</div>}
      <div class="muted small" style="max-width:340px">{r.note}</div>
      <div class="focus-actions">
        <button class="btn btn-primary btn-giant" onClick={() => setRun(!run)}>{run ? 'Pause' : ms > 0 ? 'Reprendre' : 'Démarrer'}</button>
        {onSave && <button class="btn btn-secondary" disabled={saved} onClick={async () => { if (saved) return; setSaved(true); try { await onSave(); } catch { setSaved(false); } }}>{saved ? 'Enregistré' : 'Enregistrer'}</button>}
        <button class="btn btn-secondary" onClick={() => setGuide(true)}>Guide du geste</button>
        <button class="btn btn-secondary" onClick={() => { if (!run || confirm('Fermer le chrono en cours ?')) onClose(); }}>Fermer</button>
      </div>
      {guide && <TutorialView t={pourGuide(r.gesture)} onClose={() => setGuide(false)} />}
      <div class="muted tiny">Source : {r.source}</div>
    </div>,
    document.body
  );
}
