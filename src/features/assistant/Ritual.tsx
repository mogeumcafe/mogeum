import { useEffect, useRef, useState } from 'preact/hooks';
import { signal } from '../../components/signal';
import { useWakeLock } from '../../components/wakeLock';
import { LemurFace } from '../../components/Lemur';
import { LANE_LABEL, addLane, finish, laneMs, removeLane, restartLane, running, startLane, stopLane, toRecipeSteps, totalMs, type Lane, type LaneKind, type Ritual as R } from '../../domain/ritual';
import { ART } from '../../data/tutorials';
import { TutorialView } from '../prepare/Tutorial';
import { POUROVERS } from '../../data/pourover';
import { PourRunner } from '../journal/PourRunner';

/** « 25 s » puis « 1:05 » : durée d'une voie. */
export const fmtSec = (n: number) => (n < 60 ? `${n} s` : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`);
/** « 00:20 » : temps total. */
export const clock = (n: number) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
export const laneColor = (kind: LaneKind, label = '') => ({ moudre: 'var(--ice)', shot: 'var(--lat)', lait: 'var(--esp)', versement: 'var(--fil)', infusion: 'var(--lil)', libre: /pause/i.test(label) ? 'var(--sub)' : 'var(--ac)' })[kind];
const FLASH: Record<LaneKind, string> = { moudre: '#3D9BFF', shot: '#1DB794', lait: '#E8456B', versement: '#1DB794', infusion: '#A98BFF', libre: '#FF8A5C' };
const FREE_TYPES: { n: string; kind: LaneKind }[] = [{ n: 'Moudre', kind: 'moudre' }, { n: 'Shot', kind: 'shot' }, { n: 'Lait', kind: 'lait' }, { n: 'Infusion', kind: 'infusion' }, { n: 'Versement', kind: 'versement' }, { n: 'Pause', kind: 'libre' }, { n: 'Autre', kind: 'libre' }];
const Back = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>;

interface Props { r: R; setR: (r: R) => void; kicker: string; onFinish: () => void; onToRecap: () => void; onSaveRecipe: (name: string, r: R) => Promise<void>; recipeSaved: boolean; onBack: () => void }

/** Rituel et mode libre : chaque voie a son chrono, le total tourne depuis le premier geste (planches Rituel et Libre). */
export function RitualView({ r, setR, kicker, onFinish, onToRecap, onSaveRecipe, recipeSaved, onBack }: Props) {
  const [t, setT] = useState(Date.now());
  const [guide, setGuide] = useState(false); const [pour, setPour] = useState(false);
  const [flash, setFlash] = useState<{ c: string; k: number } | null>(null);
  const [sheet, setSheet] = useState<R | null>(null); const [recipeName, setRecipeName] = useState('');
  const pourRecipe = POUROVERS.find((p) => r.name.toLowerCase().includes(p.name.toLowerCase().slice(0, 8)));
  const alerted = useRef(new Set<string>());
  const flashTimer = useRef(0);
  const anyRunning = r.lanes.some(running);
  useWakeLock(anyRunning && !sheet);
  useEffect(() => { const id = setInterval(() => setT(Date.now()), 200); return () => clearInterval(id); }, []);
  useEffect(() => () => clearTimeout(flashTimer.current), []);
  const lightUp = (kind: LaneKind) => { setFlash({ c: FLASH[kind], k: Date.now() }); clearTimeout(flashTimer.current); flashTimer.current = window.setTimeout(() => setFlash(null), 1200); };
  // Signal son + flash quand une voie atteint sa durée cible (une seule fois par voie).
  useEffect(() => {
    for (const l of r.lanes) if (running(l) && l.targetS && laneMs(l, t) >= l.targetS * 1000 && !alerted.current.has(l.id + l.startAt)) { alerted.current.add(l.id + l.startAt); signal(); lightUp(l.kind); }
  }, [t]);
  const go = (fn: (x: R) => R) => setR(fn(r));
  // Motif conseillé selon la boisson : cœur pour cappuccino et flat white, rosetta sinon ; pas de latte art sur une boisson glacée.
  const motif = /cappuccino|flat/i.test(r.name) ? 'heart' : 'rosetta';
  const art = r.iced ? undefined : ART.find((a) => a.id === motif) ?? ART[0];
  const started = r.startAt !== undefined;
  const goingN = r.lanes.filter((l) => running(l)).length;
  const runningTxt = goingN === 0 ? (started ? 'aucune voie en cours' : 'prêt') : goingN === 1 ? '1 voie en cours' : `${goingN} voies en même temps`;
  const total = Math.round(totalMs(r, t) / 1000);

  const laneCard = (l: Lane) => {
    const run = running(l); const done = l.startAt !== undefined && !run; const waiting = l.startAt === undefined;
    const sec = Math.round(laneMs(l, t) / 1000);
    let state = l.noTimer ? 'Sans chrono' : 'En attente'; let tc = 'var(--sub)';
    if (run) { state = 'En cours'; tc = 'var(--lat-t)'; }
    if (done) { state = l.noTimer ? 'Fait, sans chrono' : 'Fait'; tc = 'var(--fil-t)'; if (l.kind === 'shot' && !l.noTimer) state = sec >= 25 && sec <= 30 ? 'Dans la cible' : sec < 25 ? 'Un peu court' : 'Un peu long'; }
    const pct = l.targetS ? Math.min(100, Math.round((laneMs(l, t) / (l.targetS * 1000)) * 100)) : null;
    const c = laneColor(l.kind, l.label);
    const detail = [l.kind === 'shot' && l.targetS ? 'Cible 25 à 30 s' : '', l.hint, l.targetS && l.kind !== 'shot' ? `repère : ${fmtSec(l.targetS)}` : ''].filter(Boolean).join(' · ');
    const onBtn = () => {
      if (waiting) go((x) => { const n = Date.now(); const y = startLane(x, l.id, n); return l.noTimer ? stopLane(y, l.id, n) : y; });
      else if (run) { go((x) => stopLane(x, l.id, Date.now())); lightUp(l.kind); }
      else go((x) => restartLane(x, l.id));
    };
    const label = l.noTimer ? (done ? 'Refaire' : 'Fait') : waiting ? 'Lancer' : run ? 'Arrêter' : 'Refaire';
    const primary = waiting && true;
    return (
      <div class={`card lane ${run ? 'on' : ''}`} data-kind={l.kind}>
        <div class="lane-row">
          <span class="lane-bar" style={`background:${c}`} />
          <div class="grow">
            {r.free
              ? <input class="lane-name" aria-label="Nom de la voie" value={l.label} maxLength={40} onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); setR({ ...r, lanes: r.lanes.map((x) => (x.id === l.id ? { ...x, label: v || x.label } : x)) }); }} />
              : <div class="lane-title"><span class="hd lane-n">{l.label}</span><span class="lane-state" style={`color:${tc}`}>{state}</span></div>}
            {!l.noTimer ? <div class="hd lane-clock">{waiting ? '0 s' : fmtSec(sec)}</div> : <div class="hd lane-clock">·</div>}
            {r.free ? <div class="lane-state" style={`color:${tc}`}>{state}</div> : detail && <div class="lane-det">{detail}</div>}
          </div>
          <button class={`lane-btn press ${run ? 'run' : primary ? 'go' : ''}`} onClick={onBtn}>{label}</button>
        </div>
        {pct !== null && !r.free && <div class="lane-prog" aria-hidden="true"><div style={`width:${pct}%;background:${c}`} /></div>}
        {r.free && (
          <div class="lane-free-foot">
            <button class="lane-switch" role="switch" aria-checked={!l.noTimer} onClick={() => go((x) => ({ ...x, lanes: x.lanes.map((y) => (y.id === l.id ? { ...y, noTimer: !y.noTimer, startAt: undefined, endAt: undefined } : y)) }))}>
              <span class="sw" style={`background:${l.noTimer ? 'var(--ln)' : 'var(--ink)'}`}><span style={`left:${l.noTimer ? 3 : 21}px`} /></span>Chrono
            </button>
            {!run && <button class="lane-del press" aria-label={`Retirer ${l.label}`} onClick={() => go((x) => removeLane(x, l.id))}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>}
          </div>
        )}
        {l.kind === 'lait' && art && !r.free && <button class="asst-link" onClick={() => setGuide(true)}>Guide du motif : cœur, rosetta, tulipe ›</button>}
        {l.kind === 'versement' && pourRecipe && <button class="asst-link" onClick={() => setPour(true)}>Guide de versement ›</button>}
      </div>
    );
  };

  const finishNow = () => {
    const fin = finish(r, Date.now());
    if (r.free) { setSheet(fin); setRecipeName(r.name === 'Ma boisson' ? '' : r.name); } else { setR(fin); onFinish(); }
  };
  const steps = sheet ? toRecipeSteps(sheet, Date.now()) : [];
  const sortedLanes = sheet ? sheet.lanes.filter((l) => l.startAt !== undefined).sort((a, b) => a.startAt! - b.startAt!) : [];

  return (
    <>
      {flash && <div class="flash" key={flash.k} style={`--fc:${flash.c}`} aria-hidden="true" />}
      <div class="asst-scroll scr">
        <div class="asst-band" aria-hidden="true" />
        <div class="asst-head"><div><div class="muted small" style="font-size:13px">{kicker}</div><h1 class="hd asst-title" style="font-size:34px">{r.free ? 'Mes voies' : r.name}</h1></div><LemurFace mood={goingN ? 'ok' : 'happy'} size={48} /></div>
        <div class="ritual-total"><span class="hd ritual-clock" role="timer" aria-label="Temps total">{clock(total)}</span><span class="ritual-sub">temps total · {runningTxt}</span></div>
        <div class="lanes">
          {r.lanes.map(laneCard)}
          {r.lanes.length === 0 && <div class="card lane-empty">Aucune voie pour l’instant. Ajoute ce dont tu as besoin ci-dessous.</div>}
        </div>
        {(r.free || r.lanes.length < 5) && (
          <div class="lane-add">
            <div class="lane-add-h"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Ajouter une voie</div>
            <div class="asst-chips">
              {(r.free ? FREE_TYPES : FREE_TYPES.filter((x) => !r.lanes.some((l) => l.kind === x.kind) && x.kind !== 'libre')).map((x) => (
                <button class="chip press" onClick={() => go((y) => addLane(y, x.kind, x.n === 'Autre' ? '' : x.n))}><span class="dot" style={`background:${laneColor(x.kind, x.n)}`} />{x.n}</button>
              ))}
              {!r.free && <button class="chip press" onClick={() => go((y) => addLane(y, 'libre', ''))}><span class="dot" style="background:var(--ac)" />Autre</button>}
            </div>
            {r.free && <p class="muted tiny" style="margin:8px 2px 0;line-height:1.4">Autre ajoute une voie sans nom : écris le tien dans le champ.</p>}
          </div>
        )}
      </div>
      <div class="asst-fade" aria-hidden="true" />
      <div class="asst-bar">
        <button class="glass press asst-back" aria-label={started ? 'Abandonner' : 'Retour à l’assistant'} onClick={onBack}><Back /></button>
        <button class="asst-go press" disabled={!started} onClick={finishNow}>{r.free ? 'Terminer' : 'Terminer et noter'}</button>
      </div>
      {sheet && (
        <>
          <div class="asst-dim" />
          <div class="glass strong asst-keep" role="dialog" aria-label="Garder comme recette ?">
            <div class="grab" />
            <h2 class="hd" style="margin:0 0 4px;font-size:26px">Garder comme recette ?</h2>
            <p class="muted" style="margin:0 0 10px;font-size:13px;line-height:1.4">Temps total {clock(Math.round(totalMs(sheet, t) / 1000))}. Tes voies deviennent des étapes.</p>
            <div class="card keep-list">
              {steps.length === 0 && <div class="muted" style="padding:14px 0;font-size:14px">Aucune voie lancée : rien à convertir.</div>}
              {steps.map((s, i) => (
                <div class="keep-row"><span class="dot" style={`background:${laneColor(sortedLanes[i]?.kind ?? 'libre', s.text)}`} /><span class="grow" style="font-size:15px;font-weight:600">{i + 1}. {s.text}{s.timerS ? ` ${Math.floor(s.timerS / 60)}:${String(s.timerS % 60).padStart(2, '0')}` : ''}</span><span class="muted small">{s.withPrev ? 'en même temps' : s.timerS ? '' : 'sans chrono'}</span></div>
              ))}
            </div>
            {recipeSaved && <div style="margin-top:10px;font-size:14px;font-weight:600;color:var(--fil-t)">Recette enregistrée. <a href="#recettes" style="color:var(--lat-t)">Voir dans Recettes</a></div>}
            {!recipeSaved && steps.length > 0 && <input class="my-input keep-name" aria-label="Nom de la recette" placeholder="Nom de la recette" maxLength={40} value={recipeName} onInput={(e) => setRecipeName((e.target as HTMLInputElement).value)} />}
            <div class="keep-actions">
              {!recipeSaved && <button class="asst-cont press" style="margin:0;min-height:56px;border-radius:18px" disabled={steps.length === 0} onClick={() => onSaveRecipe(recipeName, sheet)}>Enregistrer comme recette</button>}
              <button class="keep-sec press" onClick={() => { setR(sheet); setSheet(null); onToRecap(); }}>Juste noter la boisson</button>
              <button class="keep-ghost press" onClick={() => setSheet(null)}>Retour aux voies</button>
            </div>
          </div>
        </>
      )}
      {pour && pourRecipe && <PourRunner r={pourRecipe} onClose={() => setPour(false)} />}
      {guide && art && <TutorialView t={art} onClose={() => setGuide(false)} />}
    </>
  );
}
