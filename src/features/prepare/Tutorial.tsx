import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { ART, GAUGE_NAMES, type Tutorial } from '../../data/tutorials';
import { GesturePlayer, isReducedMotion, type GestureCtl } from '../../components/GestureAnim';
import { LemurFace } from '../../components/Lemur';
import { useWakeLock } from '../../components/wakeLock';

const Ico = ({ d, size = 22 }: { d: string; size?: number }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Guide pas à pas plein écran, rendu hors du panneau flouté (portail). Échap le ferme.
 * Latte art : puces Cœur / Rosetta / Tulipe, vues de dessus et de côté, quatre jauges, « Tu sais que c'est bon quand… »,
 * « Si… alors… », astuce, puis barre d'étapes (points, précédent, pause, rejouer, ralenti, suivant).
 */
export function TutorialView({ t: t0, onClose, backLabel = 'Retour' }: { t: Tutorial; onClose: () => void; backLabel?: string }) {
  const isArt = ART.some((a) => a.id === t0.id);
  const [pat, setPat] = useState(t0.id);
  const t = isArt ? ART.find((a) => a.id === pat) ?? t0 : t0;
  const [i, setI] = useState(0);
  const [ctl, setCtl] = useState<GestureCtl>({ paused: false, slow: false, n: 0, forced: false });
  useWakeLock(true);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose(); } };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [onClose]);
  const rm = isReducedMotion();
  const total = t.steps.length;
  const s = t.steps[i]; const last = i === total - 1;
  const go = (k: number) => { setI(k); setCtl({ ...ctl, paused: false, n: ctl.n + 1, forced: false }); };
  const replay = () => setCtl({ ...ctl, paused: false, n: ctl.n + 1, forced: rm ? true : ctl.forced });
  const pickPat = (id: string) => { setPat(id); if (i >= 4) setCtl({ ...ctl, paused: false, n: ctl.n + 1, forced: false }); };
  const head = `${i + 1} sur ${total} · ${s.title ?? t.name}`;
  const node = (
    <div class="tut" role="dialog" aria-modal="true" aria-label={`Guide ${t.name}`}>
      <div class="tut-in">
        <div class="tut-head">
          <button class="glass press tut-back" onClick={onClose}><Ico d="M15 6l-6 6 6 6" />{backLabel}</button>
        </div>
        <h1 class="hd tut-h1">{isArt ? 'Guide latte art' : t.name}</h1>
        {isArt && (
          <div class="hscroll scr tut-pats" role="group" aria-label="Motif">
            {ART.map((a) => <button class="chip press" aria-pressed={a.id === pat} onClick={() => pickPat(a.id)}>{a.name}</button>)}
          </div>
        )}
        <div class="card tut-card-main">
          <GesturePlayer key={`${t.id}-${i}`} kind={s.gesture} top={s.top} side={s.side} ctl={ctl} />
          {rm && !ctl.forced && <button class="btn btn-secondary tut-lire" onClick={replay}><Ico d="M8 5v14l11-7z" />Lire l’animation</button>}
          <div class="tut-note"><Ico d="M12 11v6M12 7.5v.5M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0" size={18} /><span>Repères indicatifs : ton lait, ta tasse et ton pichet changent le geste.</span></div>
        </div>
        {s.gauges && (
          <div class="tut-gauges">{GAUGE_NAMES.map((g, k) => (
            <div class="tut-gauge"><div class="muted small">{g.n}</div><div class="gv">{s.gauges![k][1]}</div>
              <div class="gt"><span style={`left:${s.gauges![k][0] ?? 0}%;opacity:${s.gauges![k][0] === null ? 0.3 : 1}`} /></div>
              <div class="ge"><span>{g.a}</span><span>{g.b}</span></div></div>
          ))}</div>
        )}
        <h2 class="hd tut-h2" aria-live="polite">{head}</h2>
        <p class="tut-step">{s.text}</p>
        {s.good && <div class="tut-card"><h3 style="color:var(--fil-t)"><Ico d="M5 12.5l4.5 4.5L19 7.5" size={18} />Tu sais que c’est bon quand…</h3>{cap(s.good)}</div>}
        {s.ifx && <div class="tut-card"><h3 style="color:var(--lat-t)"><Ico d="M4 12h12M11 6l6 6-6 6" size={18} />Si… alors…</h3>{cap(s.ifx)}</div>}
        <div class="tut-card tut-tip"><Ico d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.7.7 1 1.5 1 2.5h6c0-1 .3-1.8 1-2.5A6 6 0 0 0 12 3z" size={20} /><span><b>Astuce{isArt ? ` ${t.name.toLowerCase()}` : ''}.</b> {cap(t.tip)}</span></div>
        {isArt && last && (
          <div class="card tut-bravo">
            <LemurFace mood="happy" size={44} />
            <div style="flex:1;min-width:0"><div class="hd" style="font-size:20px;line-height:1.15">Bravo, note ton latte</div><div class="muted" style="font-size:13px;margin-top:2px">Ton ressenti sert au prochain essai.</div></div>
          </div>
        )}
      </div>
      <div class="tut-bar glass strong">
        <div class="tut-dots" role="group" aria-label="Étapes">{t.steps.map((_, k) => <button class={`tut-dot ${k === i ? 'on' : k < i ? 'done' : ''}`} aria-label={`Étape ${k + 1} sur ${total}`} aria-current={k === i ? 'step' : undefined} onClick={() => go(k)}><i /></button>)}</div>
        <div class="tut-nav">
          <button class="btn btn-secondary tut-ib" aria-label="Étape précédente" style={i === 0 ? 'opacity:.45' : ''} onClick={() => i > 0 && go(i - 1)}><Ico d="M15 6l-6 6 6 6" /></button>
          <button class="btn btn-secondary tut-ib" aria-label={ctl.paused ? 'Lecture' : 'Pause'} onClick={() => setCtl({ ...ctl, paused: !ctl.paused })}><Ico d={ctl.paused ? 'M8 5v14l11-7z' : 'M8 5v14M16 5v14'} /></button>
          <button class="btn btn-secondary tut-ib" aria-label="Rejouer l’étape" onClick={replay}><Ico d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></button>
          <button class="btn btn-secondary tut-ib wide" aria-label="Vitesse de l’animation" aria-pressed={ctl.slow} onClick={() => setCtl({ ...ctl, slow: !ctl.slow, n: ctl.n + 1, paused: false })}>{ctl.slow ? '×0,5' : '×1'}</button>
          <button class="btn btn-primary grow" onClick={() => (last ? onClose() : go(i + 1))}>{last ? 'Terminé' : 'Suivant'}<Ico d="M9 6l6 6-6 6" /></button>
        </div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
