import { useState } from 'preact/hooks';
import { ROSETTA_PATHS, type GestureKind } from '../data/tutorials';

/**
 * Geste de latte art ou de versement : vue de dessus et vue de côté. Chaque animation se joue UNE fois, puis
 * s'arrête sur l'image finale (les images clés ne décrivent que le départ, l'état au repos est l'image finale).
 * Mouvements réduits : image fixe ; « Lire l'animation » la joue quand même (classe `gplay`).
 */
const HEART = 'M90 128 C60 108 52 84 66 70 C78 58 90 66 90 78 C90 66 102 58 114 70 C128 84 120 108 90 128 Z';
const TULIP = ['M90 126 C70 124 68 108 90 106 C112 108 110 124 90 126 Z', 'M90 106 C72 104 70 90 90 88 C110 90 108 104 90 106 Z', 'M90 88 C74 86 74 72 90 70 C106 72 106 86 90 88 Z'];
const SPIRAL = 'M90 90 m0 -4 a4 4 0 1 1 -4 4 a10 10 0 1 1 10 10 a18 18 0 1 1 -18 -18 a28 28 0 1 1 28 28 a40 40 0 1 1 -40 -40';
const CREMA = '#8B5A3C', MILK = '#FBF8F4', STEEL = '#C8CED9', STEEL_LN = '#8F96A6';
// Le cœur se tire vers l'avant (en s'éloignant du barista) : sa pointe est donc en haut.
const FLIP = 'translate(0 180) scale(1 -1)';
const CUP = 'M60 112H120L114 154Q113 162 105 162H75Q67 162 66 154Z';

const LABEL: Record<string, string> = { swirl: 'texturer le lait', cup: 'préparer la tasse', base: 'la base', white: 'le blanc apparaît', center: 'verser au centre', spiral: 'verser en spirale', heart: 'cœur', rosetta: 'rosetta', tulip: 'tulipe', pullHeart: 'trait du cœur', pullRosetta: 'trait de la rosetta', pullTulip: 'trait de la tulipe' };
const motifOf = (k: GestureKind) => (k === 'pullHeart' ? 'heart' : k === 'pullRosetta' ? 'rosetta' : k === 'pullTulip' ? 'tulip' : k);
/** Style d'une pièce animée : nom de l'animation, durée, délai (en s). */
const a = (an: string, du: number, dl = 0, extra = '') => `--an:${an};--du:${du}s;--dl:${dl}s;${extra}`;

function TopView({ kind }: { kind: GestureKind }) {
  const m = motifOf(kind);
  const pull = kind.startsWith('pull');
  const bg = <rect width="180" height="180" rx="24" fill="var(--s2)" />;
  if (kind === 'swirl') return (
    <>{bg}
      <path d="M68 34L90 8L112 34Z" fill={STEEL} stroke={STEEL_LN} stroke-width="3" stroke-linejoin="round" />
      <circle cx="90" cy="96" r="64" fill="#E9E5EE" stroke={STEEL_LN} stroke-width="3" />
      <circle cx="90" cy="96" r="54" fill={MILK} />
      <g transform="translate(0 6)"><g class="ga gs" style={a('spinA', 1.8, 0, '--sr0:-540deg')}><path d={SPIRAL} fill="none" stroke="#DDD3C5" stroke-width="3.5" stroke-linecap="round" /></g></g>
    </>
  );
  const cup = (
    <>{bg}<circle cx="90" cy="90" r="78" fill="#F4F1F8" stroke="var(--ln)" stroke-width="3" /><circle cx="90" cy="90" r="66" fill={CREMA} /><circle cx="90" cy="90" r="66" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3" /></>
  );
  if (kind === 'cup') return (
    <>{cup}
      <circle class="ga" cx="90" cy="90" r="58" fill="none" stroke="#D9A06E" stroke-width="6" style={a('fadeA', 0.8, 1.1)} />
      <g class="ga gs" style={a('spinA', 1.8, 0, '--sr0:-540deg')}><path d={SPIRAL} fill="none" stroke="#C98F5F" stroke-width="4" stroke-linecap="round" /></g>
    </>
  );
  if (kind === 'base') return (
    <>{cup}
      <circle cx="90" cy="90" r="13" fill="rgba(251,248,244,.3)" />
      {[0, 0.6].map((d) => <circle class="ga gs" cx="90" cy="90" r="9" fill="none" stroke={MILK} stroke-width="3" style={a('popA', 1.2, d)} />)}
      <circle class="ga" cx="90" cy="90" r="5" fill={MILK} style={a('fadeA', 0.4)} />
    </>
  );
  if (kind === 'white') return <>{cup}<circle class="ga gs" cx="90" cy="90" r="20" fill={MILK} style={a('growA', 1.8, 0, '--g0:.15')} /></>;
  if (kind === 'center') return (
    <>{cup}<circle class="ga gs" cx="90" cy="90" r="18" fill="rgba(255,255,255,.85)" style={a('growA', 1.6, 0, '--g0:.2')} />
      <circle class="ga gs" cx="90" cy="90" r="10" fill="none" stroke="#fff" stroke-width="3" style={a('popA', 1.2, 0.2)} /></>
  );
  if (kind === 'spiral') return <>{cup}<path class="ga gd" d={SPIRAL} pathLength="1" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" style={a('drawA', 2.4, 0, '--ez:ease-in-out')} /></>;
  return (
    <>{cup}
      {m !== 'rosetta' && <circle cx="90" cy="90" r="16" fill="rgba(251,248,244,.9)" />}
      {m === 'heart' && <g transform={FLIP}><path class={pull ? '' : 'ga gs'} d={HEART} fill="rgba(255,255,255,.92)" style={a('growA', 2, 0, '--g0:.15')} /></g>}
      {m === 'tulip' && <g transform={FLIP}>{TULIP.map((d, i) => <path class={pull ? '' : 'ga gs'} d={d} fill="rgba(255,255,255,.92)" style={a('growA', 0.7, i * 0.9, '--g0:.1')} />)}</g>}
      {m === 'rosetta' && <g transform={FLIP}>{ROSETTA_PATHS.map((d, i) => <path class={pull ? 'gd' : 'ga gd'} d={d} pathLength="1" fill="none" stroke={MILK} stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" style={a('drawA', 0.7, Math.floor(i / 2) * 0.55 + (i % 2) * 0.2, '--ez:ease-out')} />)}</g>}
      {pull && <path class="ga gd" d="M90 134 L90 52" pathLength="1" fill="none" stroke={CREMA} stroke-width="4" stroke-linecap="round" style={a('drawA', 1.1, 0.2, '--ez:ease-in-out')} />}
    </>
  );
}

const PITCHER = 'M0 0H44L38 38Q37 44 31 44H13Q7 44 6 38Z';
interface Side { tilt?: number; tiltOut?: boolean; tiltIn?: boolean; lvl: number; lvl0?: number; sy: number; ang: number; py0?: number; px0?: number; stream: number; wob?: boolean; pulse?: boolean }
const SIDE: Partial<Record<GestureKind, Side>> = {
  cup: { tilt: -14, tiltIn: true, lvl: 0, sy: 128, ang: 0, stream: 0 },
  base: { tilt: -14, lvl: 0.55, lvl0: 0.05, sy: 46, ang: 35, stream: 2 },
  white: { tiltOut: true, lvl: 0.8, lvl0: 0.55, sy: 96, ang: 30, py0: -50, stream: 4 },
  heart: { lvl: 0.95, lvl0: 0.8, sy: 100, ang: 28, stream: 4 },
  rosetta: { lvl: 0.95, lvl0: 0.8, sy: 100, ang: 28, px0: -12, stream: 3, wob: true },
  tulip: { lvl: 0.95, lvl0: 0.8, sy: 100, ang: 28, stream: 3, pulse: true },
  pullHeart: { lvl: 1, lvl0: 0.95, sy: 66, ang: 20, py0: 34, stream: 2 }
};
SIDE.pullRosetta = SIDE.pullTulip = SIDE.pullHeart;

function SideView({ kind }: { kind: GestureKind }) {
  const bg = <rect width="180" height="180" rx="24" fill="var(--s2)" />;
  const table = <line x1="12" x2="168" y1="163" y2="163" stroke="var(--ln)" stroke-width="3" stroke-linecap="round" />;
  if (kind === 'swirl') return (
    <>{bg}{table}
      <clipPath id="cl-swirl"><path d="M44 74H136L126 142Q124 156 112 156H68Q56 156 54 142Z" /></clipPath>
      <path d="M44 74H136L126 142Q124 156 112 156H68Q56 156 54 142Z" fill="#E9E5EE" stroke={STEEL_LN} stroke-width="3" stroke-linejoin="round" />
      <g clip-path="url(#cl-swirl)"><rect x="40" y="88" width="100" height="70" fill={MILK} />
        <g class="ga" style={a('fadeA', 0.6, 1.2)}><path d="M70 112q20 -14 40 0M74 130q16 10 32 0" fill="none" stroke="#DDD3C5" stroke-width="3" stroke-linecap="round" /></g></g>
      <g class="ga" style={a('moveA', 1.8, 0, '--x0:0px;--y0:-24px;--r0:0deg')}><path d="M104 16V120" stroke={STEEL_LN} stroke-width="6" stroke-linecap="round" /><circle cx="104" cy="120" r="5" fill={STEEL_LN} /></g>
    </>
  );
  const s = SIDE[kind];
  if (!s) return null;
  const id = `cl-${kind}`;
  const levelY = 162 - 50 * s.lvl; const from = (s.lvl0 ?? s.lvl); const dy = 50 * (s.lvl - from);
  const cupBody = (
    <>
      <clipPath id={id}><path d={CUP} /></clipPath>
      <path d={CUP} fill="#F4F1F8" stroke={STEEL_LN} stroke-width="3" stroke-linejoin="round" />
      <g clip-path={`url(#${id})`}>
        <rect x="56" y="150" width="68" height="14" fill={CREMA} />
        <g class="ga" style={a('lvlA', 2, 0.3, `--ly0:${dy}px`)}><rect x="56" y={levelY} width="68" height="60" fill={MILK} /></g>
      </g>
    </>
  );
  const tilted = s.tilt ? <g transform={`rotate(${s.tilt} 90 158)`}>{s.tiltIn ? <g class="ga" style={a('moveA', 1.2, 0, `--x0:0px;--y0:0px;--r0:${-s.tilt}deg;transform-origin:90px 158px;transform-box:view-box`)}>{cupBody}</g> : cupBody}</g> : s.tiltOut
    ? <g class="ga" style={a('moveA', 1.4, 0.2, '--x0:0px;--y0:0px;--r0:-14deg;transform-origin:90px 158px;transform-box:view-box')}>{cupBody}</g> : cupBody;
  const len = Math.max(4, levelY - s.sy);
  return (
    <>{bg}{table}{tilted}
      <g transform={`translate(84 ${s.sy}) rotate(${-s.ang})`} opacity=".96">
        <g class={`ga ${s.wob ? 'gs' : ''}`} style={a(s.wob ? 'wobA' : 'moveA', s.wob ? 1.2 : 1.6, 0, s.wob ? '--it:3' : `--x0:${s.px0 ?? 0}px;--y0:${s.py0 ?? 0}px;--r0:0deg`)}>
          <path d={PITCHER} fill={STEEL} stroke={STEEL_LN} stroke-width="2.5" stroke-linejoin="round" />
          <path d="M44 8H54V26H41" fill="none" stroke={STEEL_LN} stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </g>
      </g>
      {s.stream > 0 && <g class="ga" style={s.pulse ? a('pulseS', 3.6, 0.2) : a('fadeA', 0.4, 0.2)}><path d={`M84 ${s.sy + 2}V${s.sy + len}`} stroke={MILK} stroke-width={s.stream} stroke-linecap="round" /></g>}
    </>
  );
}

const hasSide = (k: GestureKind) => k !== 'center' && k !== 'spiral';
const isRm = () => { try { return document.documentElement.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

/** Une vue SVG (dessus ou côté), animée une fois. */
export function GestureAnim({ kind, size = 180, view = 'top' }: { kind: GestureKind; size?: number; view?: 'top' | 'side' }) {
  return (
    <svg class={`gesture g-${kind}`} viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={`Geste, vue ${view === 'top' ? 'de dessus' : 'de côté'} : ${LABEL[kind] ?? kind}`}>
      {view === 'top' ? <TopView kind={kind} /> : <SideView kind={kind} />}
    </svg>
  );
}

const Ico = ({ d }: { d: string }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>;

/** Commandes pilotées de l'extérieur (guide plein écran) : pause, ralenti, compteur de relecture, lecture forcée en mouvements réduits. */
export interface GestureCtl { paused: boolean; slow: boolean; n: number; forced: boolean }
export const isReducedMotion = isRm;

/**
 * Lecteur : dessus (et côté), Lecture/Pause, Rejouer, ×0,5. À monter avec une `key` par étape pour rejouer à chaque changement.
 * Avec `ctl`, les commandes sont fournies par le parent (barre du guide) et le lecteur n'affiche que les vues.
 */
export function GesturePlayer({ kind, top, side, compact = false, size, ctl }: { kind: GestureKind; top?: string; side?: string; compact?: boolean; size?: number; ctl?: GestureCtl }) {
  const [n0, setN] = useState(0);
  const [paused0, setPaused] = useState(false);
  const [slow0, setSlow] = useState(false);
  const [forced0, setForced] = useState(false);
  const n = ctl ? ctl.n : n0, paused = ctl ? ctl.paused : paused0, slow = ctl ? ctl.slow : slow0, forced = ctl ? ctl.forced : forced0;
  const rm = isRm();
  const two = hasSide(kind) && !compact;
  const replay = () => { setPaused(false); if (rm) setForced(true); setN(n0 + 1); };
  const px = size ?? (two ? 170 : 160);
  return (
    <div class={`gp ${forced ? 'gplay' : ''} ${paused ? 'gpause' : ''}`} style={`--k:${slow ? 2 : 1}`}>
      <div class="gp-views" key={n}>
        <figure><GestureAnim kind={kind} view="top" size={px} />{top && !compact && <figcaption><b>Dessus</b> · {top}</figcaption>}</figure>
        {two && <figure><GestureAnim kind={kind} view="side" size={px} />{side && <figcaption><b>Côté</b> · {side}</figcaption>}</figure>}
      </div>
      {!ctl && (
        <div class="gp-bar">
          {rm && !forced ? <button class="btn btn-secondary small-btn" onClick={replay}>Lire l’animation</button> : (
            <>
              {!compact && <button class="btn btn-secondary gp-ib" aria-label={paused ? 'Lecture' : 'Pause'} onClick={() => setPaused(!paused)}><Ico d={paused ? 'M8 5v14l11-7z' : 'M8 5v14M16 5v14'} /></button>}
              <button class="btn btn-secondary gp-ib" aria-label="Rejouer l’étape" onClick={replay}><Ico d="M4 12a8 8 0 1 0 3-6.2M4 4v5h5" /></button>
              {!compact && <button class="btn btn-secondary gp-ib" aria-label="Vitesse de l’animation" aria-pressed={slow} onClick={() => { setSlow(!slow); setN(n0 + 1); }}>{slow ? '×0,5' : '×1'}</button>}
            </>
          )}
        </div>
      )}
    </div>
  );
}
