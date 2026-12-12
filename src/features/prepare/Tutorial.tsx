import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { GAUGE_NAMES, type Tutorial } from '../../data/tutorials';
import { GesturePlayer } from '../../components/GestureAnim';
import { useWakeLock } from '../../components/wakeLock';

/** Guide pas à pas plein écran, rendu hors du panneau flouté (portail). Échap le ferme. */
export function TutorialView({ t, onClose }: { t: Tutorial; onClose: () => void }) {
  const [i, setI] = useState(0);
  useWakeLock(true);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  const s = t.steps[i]; const last = i === t.steps.length - 1;
  const node = (
    <div class="tut" role="dialog" aria-modal="true" aria-label={`Guide ${t.name}`}>
      <div class="tut-in">
        <div class="tut-head">
          <div class="muted small">{t.name} · étape {i + 1} sur {t.steps.length}</div>
          <button class="btn btn-secondary small-btn" onClick={onClose}>Fermer</button>
        </div>
        <h2 class="hd" style="margin:0;font-size:25px;line-height:1.15">{s.title ?? t.name}</h2>
        <div class="card" style="padding:10px;border-radius:28px">
          <GesturePlayer key={`${t.id}-${i}`} kind={s.gesture} top={s.top} side={s.side} />
        </div>
        {s.gauges && (
          <div class="tut-gauges">{GAUGE_NAMES.map((g, k) => (
            <div class="tut-gauge"><div class="muted small">{g.n}</div><div class="gv">{s.gauges![k][1]}</div>
              <div class="gt"><span style={`left:${s.gauges![k][0] ?? 0}%;opacity:${s.gauges![k][0] === null ? 0.3 : 1}`} /></div>
              <div class="ge"><span>{g.a}</span><span>{g.b}</span></div></div>
          ))}</div>
        )}
        <p class="tut-step" aria-live="polite">{s.text}</p>
        {s.good && <div class="tut-card"><h3 style="color:var(--fil-t)">Tu sais que c’est bon quand…</h3>{s.good}</div>}
        {s.ifx && <div class="tut-card"><h3 style="color:var(--lat-t)">Si… alors…</h3>{s.ifx}</div>}
        {(s.good || i >= 1) && <div class="muted small">Repères indicatifs : ton lait, ta tasse et ton pichet changent le geste. Astuce : {t.tip}</div>}
      </div>
      <div class="tut-bar glass strong">
        <div class="tut-dots" role="group" aria-label="Étapes">{t.steps.map((_, k) => <button class={`tut-dot ${k === i ? 'on' : k < i ? 'done' : ''}`} aria-label={`Étape ${k + 1} sur ${t.steps.length}`} aria-current={k === i ? 'step' : undefined} onClick={() => setI(k)}><i /></button>)}</div>
        <div class="tut-nav">
          <button class="btn btn-secondary" aria-label="Étape précédente" disabled={i === 0} onClick={() => setI(i - 1)}>Précédent</button>
          <button class="btn btn-primary grow" onClick={() => (last ? onClose() : setI(i + 1))}>{last ? 'Terminé' : 'Suivant'}</button>
        </div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
