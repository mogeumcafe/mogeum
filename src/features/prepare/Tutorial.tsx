import { useState } from 'preact/hooks';
import type { Tutorial } from '../../data/tutorials';
import { GestureAnim } from '../../components/GestureAnim';
import { useWakeLock } from '../../components/wakeLock';

/** Guide pas à pas plein écran : une animation, une phrase, un gros bouton. */
export function TutorialView({ t, onClose }: { t: Tutorial; onClose: () => void }) {
  const [i, setI] = useState(0);
  useWakeLock(true);
  const s = t.steps[i]; const last = i === t.steps.length - 1;
  return (
    <div class="tut" role="dialog" aria-modal="true" aria-label={`Guide ${t.name}`}>
      <div class="muted small">{t.name} · étape {i + 1} sur {t.steps.length}</div>
      <GestureAnim key={`${t.id}-${i}`} kind={s.gesture} size={220} />
      <div class="tut-step" aria-live="polite">{s.text}</div>
      <div class="tut-dots" aria-hidden="true">{t.steps.map((_, k) => <i class={k === i ? 'on' : ''} />)}</div>
      {i >= 1 && <div class="muted small" style="max-width:320px">Astuce : {t.tip}</div>}
      <div class="focus-actions">
        <button class="btn btn-secondary" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
        <button class="btn btn-primary btn-giant" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Terminé' : 'Suivant'}</button>
      </div>
      {!last && <button class="btn btn-secondary small-btn" onClick={onClose}>Fermer</button>}
    </div>
  );
}
