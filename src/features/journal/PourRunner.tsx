import { useEffect, useRef, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { POUROVERS, pourDur, type PourRecipe } from '../../data/pourover';
import { signal } from '../../components/signal';
import { useWakeLock } from '../../components/wakeLock';
import { useNowPlaying } from '../../services/nowplaying';
import { fmtClock } from '../../domain/nowplaying';
import { pourGuide } from '../../data/tutorials';
import { TutorialView } from '../prepare/Tutorial';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mmss = (x: number) => { const k = Math.max(0, Math.ceil(x - 1e-6)); return `${Math.floor(k / 60)}:${String(k % 60).padStart(2, '0')}`; };
/** Repère « remue » après le bloom : 8 s, reprises de la maquette. */
const STIR_S = 8;
const Ico = ({ d, size = 22, color }: { d: string; size?: number; color?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color ?? 'currentColor'} stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>;

/**
 * Guide de versement plein écran : poids d'eau en grand, action géante (Verse, Remue, Attends, Fini), anneau d'eau et trajet
 * vu de dessus, frise de temps, bloc de l'étape, puis écran de fin. Le chrono ne repart jamais à zéro tout seul.
 */
export function PourRunner({ r: r0, onClose, onSave }: { r: PourRecipe; onClose: () => void; onSave?: (r: PourRecipe) => Promise<void> }) {
  const [r, setR] = useState(r0);
  const [saved, setSaved] = useState(false);
  const [run, setRun] = useState(false);
  const [ms, setMs] = useState(0);
  const [guide, setGuide] = useState(false);
  const [sig, setSig] = useState('');
  useWakeLock(true);
  const t0 = useRef(0); const last = useRef(-1); const doneFired = useRef(false); const sigTimer = useRef<number>(0);
  useEffect(() => {
    if (!run) return;
    t0.current = performance.now() - ms;
    const id = setInterval(() => setMs(performance.now() - t0.current), 100);
    return () => clearInterval(id);
  }, [run]);
  useEffect(() => () => clearTimeout(sigTimer.current), []);
  const S = r.steps, n = S.length;
  const t = ms / 1000;
  useNowPlaying(run, r.name, fmtClock(Math.floor(t)));

  let idx = 0; S.forEach((x, i) => { if (t >= x.atS) idx = i; });
  const cur = S[idx];
  const pouring = t < cur.atS + pourDur(cur);
  const lastS = S[n - 1];
  const done = t >= lastS.atS + pourDur(lastS) - 1e-6;
  const disp = pouring || done ? idx : Math.min(idx + 1, n - 1);
  const D = S[disp];
  const cum: number[] = []; S.reduce((a, s, i) => (cum[i] = a + s.addG), 0);
  let w = 0; S.forEach((x) => { w += x.addG * clamp((t - x.atS) / pourDur(x)); });
  const p = done ? 1 : pouring ? clamp((t - cur.atS) / pourDur(cur)) : 0;
  const started = ms > 0 || run;
  const endT = r.endS ?? lastS.atS + pourDur(lastS) + 6;
  const tmax = Math.max(endT, lastS.atS + pourDur(lastS));

  // Signal à chaque nouvelle étape (son + flash) et à la fin ; il s'arrête alors.
  useEffect(() => {
    if (!run || done) return;
    if (idx !== last.current) {
      if (last.current !== -1 || idx > 0) { signal(); setSig(S[idx].name ?? S[idx].label); clearTimeout(sigTimer.current); sigTimer.current = window.setTimeout(() => setSig(''), 1500); }
      last.current = idx;
    }
  }, [idx, run, done]);
  useEffect(() => {
    if (run && done && !doneFired.current) { doneFired.current = true; signal(); setSig('fin des versements'); sigTimer.current = window.setTimeout(() => setSig(''), 1500); setRun(false); }
  }, [run, done]);

  // Trajet : centre pour le bloom ou le 4:6, spirale sinon (tours visuels de la maquette).
  const turns = r.gesture === 'center' || disp === 0 ? 0 : disp === 1 ? 3 : 2.5;
  const pt = (q: number): [number, number] => { const a = -Math.PI / 2 + q * turns * 2 * Math.PI, rad = 4 + 50 * q; return [120 + rad * Math.cos(a), 120 + rad * Math.sin(a)]; };
  let trj: string; let mk: [number, number];
  if (turns === 0) { trj = 'M120 112a8 8 0 1 0 .01 0z'; mk = [120, 120]; }
  else { const pts: string[] = []; for (let i = 0; i <= 90; i++) { const q = pt(i / 90); pts.push(`${q[0].toFixed(1)} ${q[1].toFixed(1)}`); } trj = 'M' + pts.join('L'); mk = pt(p); }
  const ticks = S.map((x, i) => { const a = -Math.PI / 2 + (cum[i] / r.waterG) * 2 * Math.PI; return `M${(120 + 101 * Math.cos(a)).toFixed(1)} ${(120 + 101 * Math.sin(a)).toFixed(1)}L${(120 + 118 * Math.cos(a)).toFixed(1)} ${(120 + 118 * Math.sin(a)).toFixed(1)}`; }).join('');

  // Action géante et compte à rebours.
  let act = 'Verse', actCls = 'ink', cd: string;
  const nextAt = pouring ? (idx < n - 1 ? S[idx + 1].atS : null) : D.atS;
  if (done) { act = 'Fini'; actCls = 'ok'; cd = 'Dernier versement terminé'; }
  else if (!started) { act = 'Prêt'; actCls = 'idle'; cd = 'Touche Démarrer pour lancer le chrono.'; }
  else {
    cd = nextAt === null ? 'Dernier versement en cours' : `Prochain versement dans ${mmss(nextAt - t)}`;
    if (!pouring) { act = cur.stir && t < cur.atS + pourDur(cur) + STIR_S ? 'Remue' : 'Attends'; actCls = 'idle'; }
  }
  const remue = !!cur.stir && !pouring && !done && t < cur.atS + pourDur(cur) + STIR_S;

  const jump = (sec: number, go?: boolean) => {
    t0.current = performance.now() - sec * 1000; setMs(sec * 1000); doneFired.current = false; last.current = -1;
    if (go !== undefined) setRun(go);
  };
  const toggle = () => { if (run) setRun(false); else { if (done) jump(0); setRun(true); } };
  const prev = () => jump(S[Math.max(0, idx - 1)].atS);
  const next = () => { if (idx < n - 1) jump(S[idx + 1].atS); else jump(lastS.atS + pourDur(lastS), false); };
  const restart = () => { setRun(false); jump(0); last.current = -1; };
  const saveNow = async () => {
    if (!onSave) { onClose(); return; }
    if (!saved) { setSaved(true); try { await onSave(r); } catch { setSaved(false); return; } }
    onClose();
  };
  const close = () => { if (!run || confirm('Fermer le chrono en cours ?')) onClose(); };
  const swap = (x: PourRecipe) => { if (x.id === r.id) return; setRun(false); setR(x); setMs(0); last.current = -1; doneFired.current = false; setSaved(false); };
  const recs = POUROVERS.some((x) => x.id === r.id) ? POUROVERS : [r];

  return createPortal(
    <div class="focus pour pr" role="dialog" aria-modal="true" aria-label={r.name}>
      {sig && <div class="pr-sig" role="status"><Ico d="M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7" size={16} />Signal sonore · {sig}</div>}
      <div class="pr-head">
        <button class="glass press pr-back" aria-label="Fermer le guide" onClick={close}><Ico d="M15 6l-6 6 6 6" /></button>
        <div class="pr-recs" role="group" aria-label="Recette">
          {recs.map((x) => <button aria-pressed={x.id === r.id} onClick={() => swap(x)}>{x.name}</button>)}
        </div>
      </div>

      <div class="pr-top">
        <div style="min-width:0">
          <div class="hd pr-w" aria-label="Poids d’eau versé">{Math.round(w)} g</div>
          <div class="pr-sub">cible {cum[disp]} g · <span style="color:var(--tx)">+ {Math.max(0, Math.round(cum[disp] - w))} g à verser</span></div>
        </div>
        <div style="text-align:right;flex:none">
          <div class="pr-sub" style="font-size:11px">chrono</div>
          <div class="hd pr-clk" aria-label="Chrono">{mmss(t)}</div>
        </div>
      </div>

      <div class="pr-act">
        <div class={`hd pr-act-k ${actCls}`}>{act}</div>
        <div class="pr-cd" aria-live="polite">{cd}</div>
      </div>

      <svg viewBox="0 0 240 240" width="198" height="198" role="img" style="display:block;margin:6px auto 0" aria-label={`Dripper vu de dessus : ${turns === 0 ? 'versement au centre' : 'spirale du centre vers l’extérieur'}, ${Math.round(w)} g sur ${r.waterG} g`}>
        <defs><radialGradient id="pr-bed" cx="50%" cy="46%" r="55%"><stop offset="0" stop-color="#8A5A38" /><stop offset=".6" stop-color="#6B4430" /><stop offset="1" stop-color="#4A2D1C" /></radialGradient></defs>
        <circle cx="120" cy="120" r="110" fill="none" stroke="var(--s2)" stroke-width="9" />
        <circle class="pr-ring" cx="120" cy="120" r="110" fill="none" stroke="var(--ac)" stroke-width="9" pathLength="100" transform="rotate(-90 120 120)" style={`stroke-dasharray:${(clamp(w / r.waterG) * 100).toFixed(2)} 100`} />
        <path d={ticks} fill="none" stroke="var(--tx)" stroke-width="2.4" stroke-linecap="round" opacity=".7" />
        <circle cx="120" cy="120" r="96" fill="var(--s)" stroke="var(--ln)" stroke-width="3" />
        <circle cx="120" cy="120" r="84" fill="none" stroke="var(--ln)" stroke-width="2" />
        <circle cx="120" cy="120" r="74" fill="none" stroke="var(--ln)" stroke-width="2" stroke-dasharray="3 6" />
        <circle cx="120" cy="120" r="64" fill="url(#pr-bed)" />
        <path d={trj} pathLength="1" fill="none" stroke="#FFF6EA" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity=".5" />
        <path d={trj} pathLength="1" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="butt" stroke-linejoin="round" style={`stroke-dasharray:${p.toFixed(3)} 1`} />
        <g class="pr-mk" style={`transform:translate(${mk[0]}px,${mk[1]}px);opacity:${pouring && !done ? 1 : 0.55}`}>
          <circle class="pr-pulse" r="15" fill="var(--ac)" opacity=".3" />
          <circle r="8.5" fill="#FFFFFF" stroke="#1C1A24" stroke-width="2.5" />
          <circle r="3" fill="#FF6A3D" />
        </g>
      </svg>

      <div class="pr-frise" role="img" aria-label="Frise des versements">
        <div class="pr-fr-bg" /><div class="pr-fr-on" style={`width:${(clamp(t / tmax) * 100).toFixed(2)}%`} /><div class="pr-fr-cur" style={`left:${(clamp(t / tmax) * 100).toFixed(2)}%`} />
        {S.map((x, i) => {
          const ok = t >= x.atS + pourDur(x) - 1e-6, on = pouring && i === idx && !done;
          return (
            <div class="pr-mark" style={`left:${((x.atS / tmax) * 100).toFixed(2)}%`}>
              <div class="pr-box" style={`background:${ok ? 'var(--ink)' : on ? 'var(--ac)' : 'var(--s)'};border-color:${ok ? 'var(--ink)' : on ? 'var(--ac)' : 'var(--sub)'}`}>{ok && <Ico d="M5 12.5l4.5 4.5L19 7.5" size={12} />}</div>
              <div class="pr-mt">{mmss(x.atS)}</div><div class="pr-mg">+{x.addG}</div>
            </div>
          );
        })}
      </div>

      {!done ? (
        <div class="card pr-step">
          <div class="pr-row"><span style="color:var(--lat-t)">{D.name ?? D.label}</span><span style="color:var(--sub)">{pouring ? 'En cours' : 'À venir'}</span></div>
          <div class="hd" style="font-size:21px;line-height:1.2">Versement {disp + 1} sur {n} · +{D.addG} g</div>
          <div style="font-size:13px;line-height:1.35;margin-top:2px">{D.text ?? D.label}{D.note && !D.text ? ` ${D.note}` : ''}</div>
          <div class="pr-chips">
            {(D.reps ?? []).map((x) => <span class="pr-chip">{x}</span>)}
            {remue && <span class="pr-chip ink"><Ico d="M12 12a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 12 0" size={14} />Remue</span>}
            {D.flow && <span class="pr-chip line">≈ {Math.round(D.addG / pourDur(D))} g/s · repère déduit, à ajuster</span>}
          </div>
        </div>
      ) : (
        <div class="card pr-step">
          <div style="font-size:12px;font-weight:700;color:var(--fil-t)">Dernier versement terminé</div>
          <div class="hd" style="font-size:26px;line-height:1.2">Laisse finir de couler</div>
          <div style="font-size:13px;line-height:1.35;margin-top:2px">{r.finish ?? 'Attends que tout le café ait fini de couler.'}</div>
          {S[0].stir && <span class="pr-chip ink" style="margin-top:8px"><Ico d="M12 12a2 2 0 0 1 4 0a4 4 0 0 1-8 0a6 6 0 0 1 12 0" size={14} />Remue</span>}
        </div>
      )}
      <div class="pr-rappel">{r.reminder ? `${r.reminder} ` : ''}Source : {r.source}.</div>
      <div class="pr-rappel" style="margin-top:2px">{r.note}</div>

      <div class="pr-ctl">
        {!done ? (
          <>
            <div class="pr-main">
              <button class="glass press pr-sq" aria-label="Étape précédente" onClick={prev}><Ico d="M18 6l-9 6 9 6zM6 6v12" /></button>
              <button class="press pr-go" onClick={toggle}><Ico d={run ? 'M8 5v14M16 5v14' : 'M8 5l11 7-11 7z'} size={20} color="var(--ac)" />{run ? 'Pause' : ms > 0 ? 'Reprendre' : 'Démarrer'}</button>
              <button class="glass press pr-sq" aria-label="Étape suivante" onClick={next}><Ico d="M6 6l9 6-9 6zM18 6v12" /></button>
            </div>
            <div class="pr-main">
              <button class="press pr-sec" onClick={() => jump(cur.atS, true)}><Ico d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" size={18} />Rejouer l’étape</button>
              <button class="press pr-sec" onClick={() => setGuide(true)}>Guide du geste</button>
            </div>
          </>
        ) : (
          <div class="pr-main">
            <button class="glass press pr-sq big" aria-label="Rejouer la recette" onClick={restart}><Ico d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></button>
            <button class="press pr-go big" onClick={() => void saveNow()}>{onSave ? (saved ? 'Enregistré' : 'Noter ce café') : 'Terminer'}</button>
          </div>
        )}
      </div>
      {guide && <TutorialView t={pourGuide(r.gesture)} onClose={() => setGuide(false)} />}
    </div>,
    document.body
  );
}
