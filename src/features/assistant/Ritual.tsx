import { useEffect, useRef, useState } from 'preact/hooks';
import { fmtChrono } from '../../domain/chrono';
import { signal } from '../../components/signal';
import { useWakeLock } from '../../components/wakeLock';
import { PRESET_LANES, LANE_LABEL, addLane, finish, laneMs, removeLane, restartLane, running, startLane, stopLane, totalMs, type LaneKind, type Ritual as R } from '../../domain/ritual';
import { ART } from '../../data/tutorials';
import { TutorialView } from '../prepare/Tutorial';
import { POUROVERS } from '../../data/pourover';
import { PourRunner } from '../journal/PourRunner';

/** Voies parallèles : chacune a son chrono, le total tourne depuis le premier geste. */
export function RitualView({ r, setR, onFinish, onBack }: { r: R; setR: (r: R) => void; onFinish: () => void; onBack: () => void }) {
  const [t, setT] = useState(Date.now());
  const [guide, setGuide] = useState(false); const [pour, setPour] = useState(false);
  const pourRecipe = POUROVERS.find((p) => r.name.toLowerCase().includes(p.name.toLowerCase().slice(0, 8)));
  const [custom, setCustom] = useState(''); const [noTimer, setNoTimer] = useState(false);
  const alerted = useRef(new Set<string>());
  const anyRunning = r.lanes.some(running);
  useWakeLock(anyRunning);
  useEffect(() => { const id = setInterval(() => setT(Date.now()), 200); return () => clearInterval(id); }, []);
  // Signal son + flash quand une voie atteint sa durée cible (une seule fois par voie).
  useEffect(() => {
    for (const l of r.lanes) if (running(l) && l.targetS && laneMs(l, t) >= l.targetS * 1000 && !alerted.current.has(l.id + l.startAt)) { alerted.current.add(l.id + l.startAt); signal(); }
  }, [t]);
  const go = (fn: (x: R) => R) => setR(fn(r));
  // Motif conseillé selon la boisson : cœur pour cappuccino et flat white, rosetta sinon ; pas de latte art sur une boisson glacée.
  const motif = /cappuccino|flat/i.test(r.name) ? 'heart' : 'rosetta';
  const art = r.iced ? undefined : ART.find((a) => a.id === motif) ?? ART[0];
  const started = r.startAt !== undefined;
  return (
    <div class="ritual">
      <div class="ritual-total" aria-live="off"><span class="muted small">Temps total</span><div class="hd ritual-clock">{fmtChrono(totalMs(r, t))}</div></div>
      {r.lanes.length === 0 && <p class="muted small">Aucune voie pour l’instant : ajoute-en une ci-dessous, elles peuvent tourner en même temps.</p>}
      {r.lanes.map((l) => {
        const run = running(l); const done = l.startAt !== undefined && !run;
        return (
          <div class={`card pad lane ${run ? 'on' : ''}`} data-kind={l.kind}>
            <div class="lane-top"><div><b>{l.label}</b>{l.hint && <div class="muted small">{l.hint}</div>}{l.targetS ? <div class="muted tiny">{l.kind === 'shot' ? 'repère : 25 à 30 s' : `repère : ${fmtChrono(l.targetS * 1000)}`}</div> : null}</div>
              {!l.noTimer && <div class="hd lane-clock" style={run ? 'color:var(--fil-t)' : ''}>{fmtChrono(laneMs(l, t))}</div>}</div>
            <div class="lane-actions">
              {!run && !done && <button class="btn btn-primary grow" onClick={() => go((x) => { const n = Date.now(); const y = startLane(x, l.id, n); return l.noTimer ? stopLane(y, l.id, n) : y; })}>{l.noTimer ? 'Fait' : 'Lancer'}</button>}
              {run && <button class="btn btn-primary grow" onClick={() => go((x) => stopLane(x, l.id, Date.now()))}>{l.noTimer ? 'Fait' : 'Arrêter'}</button>}
              {done && <><span class="muted small grow">Terminé{l.noTimer ? '' : ` · ${fmtChrono(laneMs(l, t))}`}</span><button class="btn btn-secondary small-btn" onClick={() => go((x) => restartLane(x, l.id))}>Refaire</button></>}
              {l.kind === 'versement' && pourRecipe && <button class="btn btn-secondary small-btn" onClick={() => setPour(true)}>Guide de versement</button>}
              {l.kind === 'lait' && art && <button class="btn btn-secondary small-btn" onClick={() => setGuide(true)}>Guide latte art</button>}
              {r.free && !run && <button class="btn btn-secondary small-btn" aria-label={`Retirer ${l.label}`} onClick={() => go((x) => removeLane(x, l.id))}>Retirer</button>}
            </div>
          </div>
        );
      })}
      {(
        <div class="card pad lane-add">
          <div class="muted small">Ajouter une voie</div>
          <div class="hscroll scr chips">{PRESET_LANES.filter((k) => r.free || !r.lanes.some((l) => l.kind === k)).map((k) => <button class="chip" onClick={() => go((x) => addLane(x, k as LaneKind, LANE_LABEL[k as LaneKind]))}>{LANE_LABEL[k as LaneKind]}</button>)}</div>
          <div class="out-row"><input aria-label="Nom d’une voie libre" placeholder="Autre (ex. Faire bouillir le chai)" maxLength={40} value={custom} onInput={(e) => setCustom((e.target as HTMLInputElement).value)} />
            <label class="small nochrono"><input type="checkbox" checked={noTimer} onChange={(e) => setNoTimer((e.target as HTMLInputElement).checked)} /> sans chrono</label>
            <button class="btn btn-secondary small-btn" disabled={!custom.trim()} onClick={() => { go((x) => addLane(x, 'libre', custom, { noTimer })); setCustom(''); }}>Ajouter</button></div>
        </div>
      )}
      <div class="sheet-actions">
        <button class="btn btn-secondary" onClick={onBack}>{started ? 'Abandonner' : 'Retour'}</button>
        <button class="btn btn-primary grow" disabled={!started} onClick={() => { setR(finish(r, Date.now())); onFinish(); }}>Terminer et noter</button>
      </div>
      {pour && pourRecipe && <PourRunner r={pourRecipe} onClose={() => setPour(false)} />}
      {guide && art && <TutorialView t={art} onClose={() => setGuide(false)} />}
    </div>
  );
}
