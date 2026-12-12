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
import { cleanRecipe, type MyRecipe } from '../../domain/myrecipes';
import type { Pick } from '../../domain/contexts';
import type { Cat, Entry } from '../../domain/types';
import { LemurFace } from '../../components/Lemur';
import { loc } from '../../i18n';
import { RitualView, clock, fmtSec, laneColor } from './Ritual';

const KEY = 'mogeum-ritual';
const COLOR: Record<Cat, Pick['color']> = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' };
const mkPick = (name: string, cat: Cat, iced = false, syrup?: string): Pick => ({ name, reason: '', iced, color: COLOR[cat], cat, syrup });
const OTHERS: Pick[] = [...QUICK_DRINKS, mkPick('Filtre V60', 'filtre'), mkPick('Cold brew', 'filtre', true), mkPick('Chai maison', 'autre'), mkPick('Thé', 'autre')];
const PRESETS: Pick[] = [mkPick('V60 Hoffmann', 'filtre'), mkPick('Chai maison', 'autre')];

type View = 'what' | 'ritual' | 'recap';
type Door = 'noter' | 'rituel' | 'libre';
const DOORS: { id: Door; n: string; s: string; c: string; icon: string }[] = [
  { id: 'noter', n: 'Juste noter', s: 'Un formulaire court, sans chrono. Dernière boisson déjà choisie.', c: 'var(--fil)', icon: 'M5 12l5 5 9-10' },
  { id: 'rituel', n: 'M’accompagner', s: 'Chrono total et voies en parallèle : moudre, shot, lait.', c: 'var(--lat)', icon: 'M12 7v5l3 2M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18' },
  { id: 'libre', n: 'Mode libre', s: 'Page vierge : tes voies, tes chronos, ta recette.', c: 'var(--lil)', icon: 'M12 5v14M5 12h14' }
];
const HELP: Record<Door, string> = { noter: '', rituel: 'Tu lances Moudre, Shot et Lait quand tu veux, même en même temps. Le temps total tourne tout seul.', libre: 'Tu pars de rien : chaque voie a un nom et un chrono facultatif. À la fin, tu peux en faire une recette.' };
const GO: Record<Door, string> = { noter: 'Enregistrer', rituel: 'Lancer l’assistant', libre: 'Ouvrir le mode libre' };

const Back = () => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>;

/** Assistant, deux questions dans l'ordre : 1) quoi ? 2) comment ? Trois portes : juste noter, m'accompagner (voies parallèles), mode libre. */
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
  const [selKey, setSelKey] = useState('');
  const [door, setDoor] = useState<Door>('rituel');
  const [redoId, setRedoId] = useState<number | null>(null);
  const [recipe, setRecipe] = useState<MyRecipe | null>(null);
  const [r, setRState] = useState<Ritual | null>(null);
  const [pourRun, setPourRun] = useState<(typeof POUROVERS)[number] | null>(null);
  const [rating, setRating] = useState(0); const [note, setNote] = useState('');
  const [saved, setSaved] = useState<{ name: string; stock?: string } | null>(null);
  const [recipeSaved, setRecipeSaved] = useState(false);
  const setR = (x: Ritual | null) => { setRState(x); try { if (x) localStorage.setItem(KEY, JSON.stringify(x)); else localStorage.removeItem(KEY); } catch { /* plein */ } };
  const saving = useRef(false);
  const method = (p: Pick) => (/cold/i.test(p.name) ? 'cold' : /chemex/i.test(p.name) ? 'chemex' : /aero/i.test(p.name) ? 'aero' : /piston|french/i.test(p.name) ? 'piston' : /kalita/i.test(p.name) ? 'kalita' : /moka/i.test(p.name) ? 'moka' : 'v60');
  const pourOf = (p: Pick) => POUROVERS.find((x) => p.name.toLowerCase().startsWith(x.name.toLowerCase().slice(0, 10)));
  const hints = (p: Pick, milkName = settings.value.defaultMilk) => ({ grind: p.cat === 'filtre' ? (g.grind[method(p)] !== undefined ? `Mouture ${g.grind[method(p)]} sur le moulin` : undefined) : `Mouture ${g.grind.esp} sur le moulin`, shot: g.baskets[g.basket] ? `${g.baskets[g.basket][0]} g → ${g.baskets[g.basket][1]} g` : undefined, milk: p.iced ? 'Lait froid : mousse légère, sans chauffer' : `Après le shot · ${fmtTemp(milkInfo(milkName)?.tempC ?? 60, settings.value.tempUnit)} environ : un peu d’air, puis tourbillon` });

  // Boissons déjà faites à la maison, sans doublon : les trois plus récentes.
  const recent = useMemo(() => {
    const seen = new Set<string>(); const out: Entry[] = [];
    for (const e of [...homeEntries].filter((x) => !x.guest).sort((a, b) => b.at - a.at)) { if (seen.has(e.drink)) continue; seen.add(e.drink); out.push(e); if (out.length === 3) break; }
    return out;
  }, [homeEntries.length, homeEntries[0]?.id]);

  useEffect(() => {
    if (!open) return;
    setSaved(null); setRating(0); setNote(''); setRecipe(null); setRedoId(null); setRecipeSaved(false); setDoor(req?.door ?? 'rituel'); setSelKey('');
    const resumed = readRitual(localStorage.getItem(KEY), Date.now());
    if (resumed && !req?.door && !req?.pickObj && req?.pick === undefined && req?.redo === undefined && !req?.recipeId && !req?.presetName) { setRState(resumed); setRedoId(resumed.redoId ?? null); setPick(mkPick(resumed.name, resumed.cat, resumed.iced, resumed.syrup)); setDoor(resumed.free ? 'libre' : 'rituel'); setView(resumed.endAt !== undefined ? 'recap' : 'ritual'); return; }
    setRState(null); setPick(null); setView('what');
    if (req?.pickObj) choose(req.pickObj, 'obj:' + req.pickObj.name);
    else if (req?.pick !== undefined && ctx.picks[req.pick]) choose(ctx.picks[req.pick], 'envie:' + req.pick);
    else if (req?.redo !== undefined) { const e = homeEntries.find((x) => x.id === req.redo); if (e) { setRedoId(e.id ?? null); choose(mkPick(e.drink, e.cat, !!e.iced, undefined), 'redo:' + e.drink); } }
    else if (req?.presetName) choose(OTHERS.find((p) => p.name === req.presetName) ?? mkPick(req.presetName, req.presetName.includes('V60') || req.presetName.includes('Cold') ? 'filtre' : 'autre'), 'preset:' + req.presetName);
    else if (req?.recipeId) { const m = mine.find((x) => x.id === req.recipeId); if (m) pickRecipe(m); }
    else {
      // Le bouton d'action doit toujours être utilisable : on présélectionne la dernière boisson maison (jamais une suggestion), à défaut un espresso.
      const l = recent[0];
      if (l) { setRedoId(l.id ?? null); setPick(mkPick(l.drink, l.cat, !!l.iced)); setSelKey('redo:' + l.drink); }
      else { const p = OTHERS.find((x) => x.cat === 'espresso') ?? OTHERS[0]; setPick(p); setSelKey('autre:' + p.name); }
    }
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && view === 'what' && close();
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [open, view]);

  const close = () => { assistantOpen.value = null; };
  function choose(p: Pick, key: string) { setPick(p); setSelKey(key); if (req?.door === 'rituel') start(p, false, null); else if (req?.door === 'libre') start(p, true, null); else if (req?.door === 'noter') note1(p); }
  function pickRecipe(m: MyRecipe) { setRecipe(m); setRedoId(null); const p = mkPick(m.name, m.cat ?? 'autre'); setPick(p); setSelKey('mine:' + m.id); if (req?.door === 'rituel') start(p, false, m); }
  function note1(p: Pick) { close(); prepareOpen.value = { where: 'home', custom: p, redo: redoId ?? undefined, resume: redoId === null }; }
  function start(p: Pick, free: boolean, rec: MyRecipe | null) {
    const lanes = free ? [] : rec ? rec.steps.map((s, i) => ({ id: `s${i}`, kind: 'libre' as const, label: s.text, noTimer: !s.timerS, targetS: s.timerS })) : lanesFor(p.cat, hints(p));
    setR({ ...newRitual(p.name, p.cat, p.iced, lanes, free), syrup: p.syrup, beanId: req?.beanId, redoId: redoId ?? undefined }); setView('ritual');
  }
  /** Enregistre la boisson : avec les temps du rituel, ou directement (« Juste noter »). */
  async function commit(withRitual: Ritual | null) {
    if (!pick || saving.current) return;
    saving.current = true;
    const old = redoId ? homeEntries.find((x) => x.id === redoId) : undefined;
    let st: PrepareState = initialPrepare(pick, settings.value.defaultMilk, g.grind.esp, g.baskets[g.basket]);
    if (pick.cat === 'filtre') st = { ...st, dose: pourOf(pick)?.coffeeG ?? g.doses[method(pick)] ?? 15 };
    if (old) st = { ...st, dose: old.doseG ?? st.dose, yieldG: old.yieldG ?? st.yieldG, grind: old.grind ?? st.grind, milk: old.milkType ?? st.milk, auto: old.milkAuto ?? st.auto };
    const bean = beans.find((b) => b.id === (req?.beanId ?? withRitual?.beanId ?? old?.beanId) && b.family === 'cafe' && !b.archived && b.remainingG > 0) ?? defaultBean(beans, st.dose);
    const oldSyrup = old?.syrupId ? syrups.find((s) => s.id === old.syrupId) : undefined;
    let e = buildEntry(oldSyrup ? { ...st, syrupOn: true } : st, bean, oldSyrup ?? findSyrup(syrups, pick.syrup), Date.now());
    if (e.cat === 'espresso' || e.cat === 'latte') e.basket = g.basket;
    if (withRitual) e = applyToEntry(e, withRitual, Date.now());
    if (rating) e.rating = rating; if (note.trim()) e.note = note.trim().slice(0, 500);
    try {
      await saveEntry(db, e);
      try { localStorage.removeItem(KEY); } catch { /* rien */ }
      const left = bean && e.doseG ? Math.max(0, Math.round(bean.remainingG - e.doseG)) : undefined;
      setSaved({ name: pick.name, stock: bean && left !== undefined ? `Stock mis à jour : ${bean.name}, ${left} g restants.` : undefined });
    } finally { saving.current = false; }
  }
  async function saveAsRecipe(name: string, rr: Ritual) {
    const rec = cleanRecipe({ id: `r${Date.now()}`, name: name.trim() || rr.name, steps: toRecipeSteps(rr, Date.now()), createdAt: Date.now(), cat: pick?.cat ?? 'autre' });
    if (rec) { await setKv('myrecipes', [...mine, rec]); setRecipeSaved(true); }
  }
  const done = () => { setSaved(null); setR(null); close(); };

  const sel = (key: string, p: Pick, redo: number | null = null, rec: MyRecipe | null = null) => { setRecipe(rec); setRedoId(redo); if (rec) pickRecipe(rec); else choose(p, key); };
  const chip = (key: string, label: string, onPick: () => void) => <button class="chip" aria-pressed={selKey === key} onClick={onPick}>{label}</button>;
  const poured = pick ? pourOf(pick) : undefined;
  const detail = pick ? (recipe ? `Ma recette · ${recipe.steps.length} étape${recipe.steps.length > 1 ? 's' : ''}` : [pick.cat === 'latte' || pick.cat === 'espresso' ? `Bambino Plus${hints(pick).shot ? ` · ${hints(pick).shot}` : ''}` : pick.cat === 'filtre' ? hints(pick).grind : '', pick.reason].filter(Boolean).join(' · ')) : '';
  const free = selKey === 'zero';
  const kicker = `Maison · ${date.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'short' })}`;
  const beanName = r ? (r.cat === 'autre' ? '' : defaultBean(beans, 18)?.name ?? '') : '';
  const rkick = r?.free ? 'Mode libre · sans recette' : `Rituel${beanName ? ` · ${beanName}` : ''}${r && (r.cat === 'latte' || r.cat === 'espresso') ? ' · Bambino Plus' : ''}`;

  return (
    <>
      <div class={`sheet asst-page ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Assistant" aria-hidden={!open}>
        {view === 'what' && (
          <>
            <div class="asst-scroll scr">
              <div class="asst-band" aria-hidden="true" />
              <div class="asst-head"><div><div class="muted small" style="font-size:13px">{kicker}</div><h1 class="hd asst-title">Assistant</h1></div><LemurFace mood="happy" size={52} /></div>

              <h2 class="asst-h2">1 · QUOI ?</h2>
              <div class="asst-groups">
                {recent.length > 0 && <div class="asst-sec"><div class="asst-lab">Refaire (tes dernières boissons maison)</div><div class="asst-chips">{recent.map((e) => chip('redo:' + e.drink, e.drink, () => sel('redo:' + e.drink, mkPick(e.drink, e.cat, !!e.iced, undefined), e.id ?? null)))}</div></div>}
                <div class="asst-sec"><div class="asst-lab">Mes recettes</div><div class="asst-chips">
                  {mine.slice(0, 12).map((m) => chip('mine:' + m.id, m.name, () => sel('mine:' + m.id, mkPick(m.name, m.cat ?? 'autre'), null, m)))}
                  {PRESETS.map((p) => chip('preset:' + p.name, p.name, () => sel('preset:' + p.name, p)))}
                </div></div>
                <div class="asst-sec"><div class="asst-lab">Envie du moment (une suggestion, jamais imposée)</div><div class="asst-chips">{ctx.picks.map((p, i) => chip('envie:' + i, p.name, () => sel('envie:' + i, p)))}</div></div>
                <div class="asst-sec"><div class="asst-lab">Autre</div><div class="asst-chips scroll scr">
                  {OTHERS.filter((p) => !PRESETS.some((x) => x.name === p.name)).map((p) => chip('autre:' + p.name, p.name, () => sel('autre:' + p.name, p)))}
                  {chip('zero', 'Autre boisson', () => sel('zero', mkPick('Ma boisson', 'autre')))}
                </div></div>
              </div>

              <h2 class="asst-h2">2 · COMMENT ?</h2>
              <div class="asst-doors" role="group" aria-label="Comment">
                {DOORS.map((d) => (
                  <button class={`door press ${door === d.id ? 'on' : ''}`} aria-pressed={door === d.id} onClick={() => setDoor(d.id)}>
                    <span class="door-ic" style={`background:${d.c}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d.icon} /></svg></span>
                    <span class="grow"><span class="hd door-n">{d.n}</span><span class="door-s">{d.s}</span></span>
                  </button>
                ))}
              </div>

              {pick && (
                <div class="card asst-card">
                  <div class="asst-card-top"><span class="hd asst-card-n">{pick.name}</span><span class="muted small">{detail}</span></div>
                  {free && <input class="my-input asst-name" aria-label="Nom de la boisson" placeholder="Nom de la boisson" maxLength={40} onInput={(e) => { const v = (e.target as HTMLInputElement).value.trim(); setPick({ ...pick, name: v || 'Ma boisson' }); }} />}
                  {door === 'noter' ? (
                    <>
                      <div class="asst-stars" role="group" aria-label="Note">{[1, 2, 3, 4, 5].map((n) => <button aria-label={`${n} sur 5`} aria-pressed={rating === n} onClick={() => setRating(rating === n ? 0 : n)}><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill={n <= rating ? 'var(--lat)' : 'none'} stroke="var(--lat)" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg></button>)}</div>
                      <button class="asst-link" onClick={() => note1(pick)}>Régler les détails (dose, lait, sirop) ›</button>
                    </>
                  ) : <div class="asst-help">{HELP[door]}</div>}
                  {door !== 'noter' && poured && <button class="asst-link" onClick={() => setPourRun(poured)}>Guide de versement ›</button>}
                </div>
              )}
              {!pick && <p class="muted small asst-hint">Choisis une boisson, puis la façon de la préparer. La suggestion du moment n’est qu’une puce parmi d’autres.</p>}
            </div>
            <div class="asst-fade" aria-hidden="true" />
            <div class="asst-bar">
              <button class="glass press asst-back" aria-label="Retour à l’accueil" onClick={close}><Back /></button>
              <button class="asst-go press" onClick={() => { if (!pick) { document.querySelector('.asst-scroll')?.scrollTo({ top: 0, behavior: 'smooth' }); return; } if (door === 'noter') commit(null); else start(pick, door === 'libre', door === 'rituel' ? recipe : null); }}>{pick ? `${GO[door]} · ${pick.name}` : 'Choisis une boisson'}</button>
            </div>
          </>
        )}
        {view === 'ritual' && r && pick && (
          <RitualView r={r} setR={setR} kicker={rkick} onFinish={() => setView('recap')}
            onToRecap={() => setView('recap')} onSaveRecipe={saveAsRecipe} recipeSaved={recipeSaved} onBack={() => { setR(null); setView('what'); }} />
        )}
        {view === 'recap' && r && pick && (
          <>
            <div class="asst-scroll scr">
              <div class="asst-band" aria-hidden="true" />
              <div class="asst-head"><div><div class="muted small" style="font-size:13px">{r.free ? 'Mode libre terminé' : 'Rituel terminé'}</div><h1 class="hd asst-title" style="font-size:34px">{r.name}</h1></div><LemurFace mood="happy" size={96} /></div>
              <div class="card recap-card">
                <div class="recap-total"><span class="muted bold" style="font-size:13px">Temps total</span><span class="hd recap-big">{clock(Math.round(totalMs(r, Date.now()) / 1000))}</span></div>
                {toTimings(r, Date.now()).length === 0 && <div class="recap-row"><span class="muted">Aucune voie lancée : rien à relever.</span></div>}
                {r.lanes.filter((l) => l.startAt !== undefined).map((l) => (
                  <div class="recap-row"><span class="recap-dot" style={`background:${laneColor(l.kind, l.label)}`} /><span class="grow recap-n">{l.label}</span>
                    <span class="muted small">{l.noTimer ? 'sans chrono' : `de ${clock(Math.round(((l.startAt ?? 0) - (r.startAt ?? 0)) / 1000))} à ${clock(Math.round((((l.endAt ?? Date.now()) - (r.startAt ?? 0))) / 1000))}`}</span>
                    <span class="hd recap-t">{l.noTimer ? '·' : fmtSec(Math.round(((l.endAt ?? Date.now()) - (l.startAt ?? 0)) / 1000))}</span></div>
                ))}
              </div>
              <p class="muted recap-p">Les temps de chaque voie sont gardés avec la boisson, dans le Carnet. Tu pourras les comparer au prochain essai.</p>
              <div class="asst-stars" role="group" aria-label="Note">{[1, 2, 3, 4, 5].map((n) => <button aria-label={`${n} sur 5`} aria-pressed={rating === n} onClick={() => setRating(rating === n ? 0 : n)}><svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" fill={n <= rating ? 'var(--lat)' : 'none'} stroke="var(--lat)" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg></button>)}</div>
              <label class="edit-field"><span class="muted tiny">Note (facultatif)</span><input type="text" maxLength={500} value={note} onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
            </div>
            <div class="asst-fade" aria-hidden="true" />
            <div class="asst-bar">
              <button class="glass press asst-back" aria-label="Reprendre le rituel" disabled={!!saved} onClick={() => { setR({ ...r, endAt: undefined }); setView('ritual'); }}><Back /></button>
              <button class="asst-go press" disabled={!!saved} onClick={() => commit(r)}>Noter la boisson</button>
            </div>
          </>
        )}
        {saved && (
          <div class="glass strong asst-saved" role="status">
            <div style="display:flex;justify-content:center"><LemurFace mood="happy" size={120} /></div>
            <div class="hd" style="font-size:24px;margin-top:4px">{saved.name} noté</div>
            <div class="muted" style="font-size:13px;margin-top:2px">{saved.stock ?? 'Ajouté au carnet.'}</div>
            <button class="asst-cont press" onClick={done}>Continuer</button>
          </div>
        )}
      </div>
      {pourRun && <PourRunner r={pourRun} onClose={() => setPourRun(null)} onSave={async () => { const st = { ...initialPrepare(pick!, settings.value.defaultMilk, g.grind.esp), dose: pourRun.coffeeG }; await saveEntry(db, buildEntry(st, defaultBean(beans, pourRun.coffeeG), undefined, Date.now())); setPourRun(null); close(); }} />}
    </>
  );
}
