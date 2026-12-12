import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { assistantOpen, db, now, prepareOpen, settings, useLive, weather } from '../../state';
import { setKv, useKv } from '../../db/kv';
import { resolveContext } from '../../domain/context';
import { QUICK_DRINKS, buildEntry, defaultBean, findSyrup, initialPrepare, type PrepareState } from '../../domain/prepare';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { milkInfo } from '../../domain/milk';
import { fmtTemp } from '../../domain/units';
import { POUROVERS } from '../../data/pourover';
import { PourRunner } from '../journal/PourRunner';
import { saveEntry } from '../../db/ops';
import { applyToEntry, lanesFor, newRitual, readRitual, toRecipeSteps, totalMs, toTimings, type Ritual } from '../../domain/ritual';
import { lastHomeEntry } from '../../domain/home';
import { fmtChrono } from '../../domain/chrono';
import { cleanRecipe, type MyRecipe } from '../../domain/myrecipes';
import type { Pick } from '../../domain/contexts';
import type { Cat } from '../../domain/types';
import { RitualView } from './Ritual';

const KEY = 'mogeum-ritual';
const COLOR: Record<Cat, Pick['color']> = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' };
const mkPick = (name: string, cat: Cat, iced = false, syrup?: string): Pick => ({ name, reason: '', iced, color: COLOR[cat], cat, syrup });
const OTHERS: Pick[] = [...QUICK_DRINKS, mkPick('Filtre V60', 'filtre'), mkPick('Cold brew', 'filtre', true), mkPick('Chai maison', 'autre'), mkPick('Thé', 'autre')];

type View = 'what' | 'how' | 'ritual' | 'recap';

/** Assistant : 1) quoi ? 2) comment ? Trois portes : juste noter, m'accompagner (voies parallèles), mode libre. */
export function AssistantSheet() {
  const req = assistantOpen.value; const open = req !== null;
  const date = new Date(now.value);
  const { ctx } = useMemo(() => resolveContext(date, settings.value, weather.value), [Math.floor(now.value / 60000), settings.value, weather.value]);
  const homeEntries = useLive(() => db.entries.where('where').equals('home').reverse().limit(30).sortBy('at')) ?? [];
  const beans = useLive(() => db.beans.toArray()) ?? []; const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const [mine] = useKv<MyRecipe[]>('myrecipes', []);
  const [rawGear] = useKv<GearState>('gear', defaultGear()); const g = migrateGear(rawGear);
  const [view, setView] = useState<View>('what');
  const [pick, setPick] = useState<Pick | null>(null);
  const [redoId, setRedoId] = useState<number | null>(null);
  const [recipe, setRecipe] = useState<MyRecipe | null>(null);
  const [r, setRState] = useState<Ritual | null>(null);
  const [pourRun, setPourRun] = useState<(typeof POUROVERS)[number] | null>(null);
  const [rating, setRating] = useState(0); const [note, setNote] = useState(''); const [asRecipe, setAsRecipe] = useState(''); const [saved, setSaved] = useState(false);
  const last = lastHomeEntry(homeEntries);
  const setR = (x: Ritual | null) => { setRState(x); try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch { /* plein */ } };
  const saving = useRef(false); const closeTimer = useRef(0);
  const method = (p: Pick) => (/cold/i.test(p.name) ? 'cold' : /chemex/i.test(p.name) ? 'chemex' : /aero/i.test(p.name) ? 'aero' : /piston|french/i.test(p.name) ? 'piston' : /kalita/i.test(p.name) ? 'kalita' : /moka/i.test(p.name) ? 'moka' : 'v60');
  const pourOf = (p: Pick) => POUROVERS.find((x) => p.name.toLowerCase().startsWith(x.name.toLowerCase().slice(0, 10)));
  const hints = (p: Pick, milkName = settings.value.defaultMilk) => ({ grind: p.cat === 'filtre' ? (g.grind[method(p)] !== undefined ? `Mouture ${g.grind[method(p)]} sur le moulin` : undefined) : `Mouture ${g.grind.esp} sur le moulin`, shot: g.baskets[g.basket] ? `${g.baskets[g.basket][0]} g → ${g.baskets[g.basket][1]} g` : undefined, milk: p.iced ? 'Lait froid : mousse légère, sans chauffer' : `Après le shot · ${fmtTemp(milkInfo(milkName)?.tempC ?? 60, settings.value.tempUnit)} environ : un peu d’air, puis tourbillon` });

  useEffect(() => {
    if (!open) return;
    clearTimeout(closeTimer.current); setSaved(false); setRating(0); setNote(''); setAsRecipe(''); setRecipe(null); setRedoId(null);
    const resumed = readRitual(localStorage.getItem(KEY), Date.now());
    if (resumed && !req?.door && !req?.pickObj && req?.pick === undefined && req?.redo === undefined && !req?.recipeId && !req?.presetName) { setRState(resumed); setRedoId(resumed.redoId ?? null); setPick(mkPick(resumed.name, resumed.cat, resumed.iced, resumed.syrup)); setView(resumed.endAt !== undefined ? 'recap' : 'ritual'); return; }
    setRState(null); setPick(null); setView('what');
    if (req?.pickObj) choose(req.pickObj);
    else if (req?.pick !== undefined && ctx.picks[req.pick]) choose(ctx.picks[req.pick]);
    else if (req?.redo !== undefined) { const e = homeEntries.find((x) => x.id === req.redo); if (e) { setRedoId(e.id ?? null); choose(mkPick(e.drink, e.cat, !!e.iced, undefined)); } }
    else if (req?.presetName) choose(OTHERS.find((p) => p.name === req.presetName) ?? mkPick(req.presetName, req.presetName.includes('V60') || req.presetName.includes('Cold') ? 'filtre' : 'autre'));
    else if (req?.recipeId) { const m = mine.find((x) => x.id === req.recipeId); if (m) pickRecipe(m); }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && view !== 'ritual' && view !== 'recap' && close();
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [open, view]);

  const close = () => { assistantOpen.value = null; };
  function choose(p: Pick) { setPick(p); setView(req?.door ? 'how' : 'how'); if (req?.door === 'rituel') start(p, false, null); else if (req?.door === 'libre') start(p, true, null); else if (req?.door === 'noter') note1(p); }
  function pickRecipe(m: MyRecipe) { setRecipe(m); setRedoId(null); const p = mkPick(m.name, m.cat ?? 'autre'); setPick(p); if (req?.door === 'rituel') start(p, false, m); else setView('how'); }
  function note1(p: Pick) { close(); prepareOpen.value = { where: 'home', custom: p, redo: redoId ?? undefined, resume: redoId === null }; }
  function start(p: Pick, free: boolean, rec: MyRecipe | null) {
    const lanes = free ? [] : rec ? rec.steps.map((s, i) => ({ id: `s${i}`, kind: 'libre' as const, label: s.text, noTimer: !s.timerS, targetS: s.timerS })) : lanesFor(p.cat, hints(p));
    setR({ ...newRitual(p.name, p.cat, p.iced, lanes, free), syrup: p.syrup, beanId: req?.beanId, redoId: redoId ?? undefined }); setView('ritual');
  }
  async function save() {
    if (!r || !pick || saving.current) return;
    saving.current = true;
    const old = redoId ? homeEntries.find((x) => x.id === redoId) : undefined;
    let st: PrepareState = initialPrepare(pick, settings.value.defaultMilk, g.grind.esp, g.baskets[g.basket]);
    if (pick.cat === 'filtre') st = { ...st, dose: pourOf(pick)?.coffeeG ?? g.doses[method(pick)] ?? 15 };
    if (old) st = { ...st, dose: old.doseG ?? st.dose, yieldG: old.yieldG ?? st.yieldG, grind: old.grind ?? st.grind, milk: old.milkType ?? st.milk, auto: old.milkAuto ?? st.auto };
    const bean = beans.find((b) => b.id === (req?.beanId ?? r.beanId ?? old?.beanId) && b.family === 'cafe' && !b.archived && b.remainingG > 0) ?? defaultBean(beans, st.dose);
    const oldSyrup = old?.syrupId ? syrups.find((s) => s.id === old.syrupId) : undefined;
    let e = buildEntry(oldSyrup ? { ...st, syrupOn: true } : st, bean, oldSyrup ?? findSyrup(syrups, pick.syrup), Date.now());
    if (e.cat === 'espresso' || e.cat === 'latte') e.basket = g.basket;
    e = applyToEntry(e, r, Date.now());
    if (rating) e.rating = rating; if (note.trim()) e.note = note.trim().slice(0, 500);
    try {
      await saveEntry(db, e);
      try { localStorage.removeItem(KEY); } catch { /* rien */ }
      setSaved(true);
      try { if (asRecipe.trim()) { const rec = cleanRecipe({ id: `r${Date.now()}`, name: asRecipe.trim(), steps: toRecipeSteps(r, Date.now()), createdAt: Date.now(), cat: pick.cat }); if (rec) await setKv('myrecipes', [...mine, rec]); } } catch { /* la boisson est enregistrée ; seule la recette a échoué */ }
    } finally { saving.current = false; }
    setSaved(true); closeTimer.current = window.setTimeout(() => { setSaved(false); setR(null); close(); }, document.documentElement.classList.contains('rm') ? 500 : 1200);
  }

  const chip = (p: Pick, label = p.name, redo: number | null = null) => <button class="chip" onClick={() => { setRecipe(null); setRedoId(redo); choose(p); }}>{label}</button>;
  return (
    <>
      <button class={`scrim ${open ? 'on' : ''}`} aria-label="Fermer l’assistant" tabIndex={open ? 0 : -1} onClick={() => view !== 'ritual' && view !== 'recap' && close()} />
      <div class={`sheet glass strong ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Assistant" aria-hidden={!open}>
        <div class="grab" />
        {view === 'what' && (
          <>
            <div class="sheet-head"><div><div class="muted small">Assistant · 1 sur 2</div><div class="hd sheet-title">Qu’est-ce qu’on prépare ?</div></div></div>
            {last && <div class="asst-sec"><div class="muted small">Refaire</div><div class="hscroll scr chips">{chip(mkPick(last.drink, last.cat, !!last.iced), `${last.drink} (la dernière)`, last.id ?? null)}</div></div>}
            {mine.length > 0 && <div class="asst-sec"><div class="muted small">Mes recettes</div><div class="hscroll scr chips">{mine.slice(0, 12).map((m) => <button class="chip" onClick={() => pickRecipe(m)}>{m.name}</button>)}</div></div>}
            <div class="asst-sec"><div class="muted small">Envie du moment · suggestion</div><div class="hscroll scr chips">{ctx.picks.map((p) => chip(p))}</div></div>
            <div class="asst-sec"><div class="muted small">Autre chose</div><div class="hscroll scr chips">{OTHERS.map((p) => chip(p))}</div></div>
            <div class="sheet-actions"><button class="btn btn-secondary" onClick={close}>Fermer</button><button class="btn btn-secondary grow" onClick={() => { setRecipe(null); setRedoId(null); setPick(mkPick('Ma boisson', 'autre')); setView('how'); }}>Partir de zéro</button></div>
          </>
        )}
        {view === 'how' && pick && (
          <>
            <div class="sheet-head"><div><div class="muted small">Assistant · 2 sur 2</div><div class="hd sheet-title">{pick.name}</div></div></div>
            <div class="asst-doors">
              {POUROVERS.find((p) => pick.name.toLowerCase().startsWith(p.name.toLowerCase().slice(0, 10))) && <button class="card pad door" onClick={() => setPourRun(POUROVERS.find((p) => pick.name.toLowerCase().startsWith(p.name.toLowerCase().slice(0, 10)))!)}><b>Guide de versement</b><span class="muted small">Pesée, chrono et versements de la recette sourcée.</span></button>}
              <button class="card pad door" onClick={() => note1(pick)}><b>Juste noter</b><span class="muted small">J’ai déjà fait ma boisson : dose, note, c’est tout.</span></button>
              <button class="card pad door" onClick={() => start(pick, false, recipe)}><b>M’accompagner</b><span class="muted small">Chrono total et voies en parallèle : moudre, shot, lait…</span></button>
              <button class="card pad door" onClick={() => start(pick, true, null)}><b>Mode libre</b><span class="muted small">Page vierge : tu ajoutes tes propres voies au fil de l’eau.</span></button>
            </div>
            <div class="sheet-actions"><button class="btn btn-secondary" onClick={() => setView('what')}>Changer de boisson</button></div>
          </>
        )}
        {view === 'ritual' && r && pick && (
          <>
            <div class="sheet-head"><div><div class="muted small">{r.free ? 'Mode libre' : 'Rituel'}</div><div class="hd sheet-title">{r.name}</div></div></div>
            <RitualView r={r} setR={setR} onFinish={() => setView('recap')} onBack={() => { setR(null); setView('how'); }} />
          </>
        )}
        {view === 'recap' && r && pick && (
          <>
            <div class="sheet-head"><div><div class="muted small">C’est prêt</div><div class="hd sheet-title">{r.name}</div></div></div>
            <div class="card pad"><div class="muted small">Temps total</div><div class="hd ritual-clock">{fmtChrono(totalMs(r, Date.now()))}</div>
              {toTimings(r, Date.now()).map((x) => <div class="row"><span class="muted">{x.label}</span><b>{fmtChrono(x.ms)}</b></div>)}</div>
            <div class="stars" role="group" aria-label="Note">{[1, 2, 3, 4, 5].map((n) => <button class="chip" aria-pressed={rating === n} aria-label={`${n} sur 5`} onClick={() => setRating(rating === n ? 0 : n)}>{n}</button>)}</div>
            <label class="edit-field"><span class="muted tiny">Note (facultatif)</span><input type="text" maxLength={500} value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
            {r.free && <label class="edit-field"><span class="muted tiny">Enregistrer comme recette (donne-lui un nom)</span><input type="text" maxLength={40} value={asRecipe} onInput={(e) => setAsRecipe((e.target as HTMLInputElement).value)} /></label>}
            <div class="sheet-actions"><button class="btn btn-secondary" disabled={saved} onClick={() => { setR({ ...r, endAt: undefined }); setView('ritual'); }}>Retour</button><button class="btn btn-primary grow" onClick={save} disabled={saved}>{saved ? 'Enregistré' : 'Enregistrer'}</button></div>
          </>
        )}
      </div>
      {pourRun && <PourRunner r={pourRun} onClose={() => setPourRun(null)} onSave={async () => { const st = { ...initialPrepare(pick!, settings.value.defaultMilk, g.grind.esp), dose: pourRun.coffeeG }; await saveEntry(db, buildEntry(st, defaultBean(beans, pourRun.coffeeG), undefined, Date.now())); setPourRun(null); close(); }} />}
    </>
  );
}
