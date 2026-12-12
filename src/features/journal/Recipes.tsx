import { useRef, useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { defaultGear, GEAR_CATS, migrateGear, type GearState } from '../../data/gear';
import { duplicateRecipe, listRecipes, recipeEntry, recipeStatus, type Amounts, type Recipe } from '../../data/recipes';
import { Switch } from '../../components/Controls';
import { MyBody, MyEditor, cleanRecipe } from './MyRecipes';
import { startTimer, type LongTimer } from '../../domain/longtimer';
import { myRecipeEntry, type MyRecipe } from '../../domain/myrecipes';
import { POUROVERS, cumulative, scalePour, type PourRecipe } from '../../data/pourover';
import { ART, pourGuide, type Tutorial } from '../../data/tutorials';
import { PourRunner } from './PourRunner';
import { TutorialView } from '../prepare/Tutorial';
import { db, useLive, openAssistant } from '../../state';
import { saveEntry } from '../../db/ops';
import { defaultBean, pourEntry } from '../../domain/prepare';
import type { Cat } from '../../domain/types';

const toolName = (() => { const m = new Map<string, string>(); for (const c of GEAR_CATS) for (const i of c.items) m.set(i.id, i.name); return (id: string) => m.get(id) ?? id; })();

type Fam = 'tout' | 'cafe' | 'the' | 'ver' | 'perso';
const FAMS: [Fam, string][] = [['tout', 'Tout'], ['cafe', 'Café'], ['the', 'Chai et thé'], ['ver', 'Versements'], ['perso', 'Mes recettes']];
const FAM_KEY = 'mogeum-recipes-fam';
const readFam = (): Fam => { try { const v = localStorage.getItem(FAM_KEY); return v === 'cafe' || v === 'the' || v === 'ver' || v === 'perso' ? v : 'tout'; } catch { return 'tout'; } };
/** Outil de dose (réglages de matériel) d'une recette de café, quand il existe. */
const DOSE_OF: Record<string, string> = { v60: 'v60', kalitawave: 'kalita', moka: 'moka', piston: 'piston', aero: 'aero', chemex: 'chemex', cold: 'cold' };
const COLOR_OF = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' } as const;
/** Matériel d'un filtre à versements : un V60 (ou équivalent), une bouilloire, une balance. */
const POUR_NEEDS = { any: ['v60h'], tools: ['bouil', 'balance'] };

/**
 * Point d'appel unique pour « Lancer avec l'assistant ». Ouvre l'assistant sur la voie « rituel » avec la boisson choisie.
 */
export function launchRecipe(r: Recipe, _amounts?: Amounts): void { launchPick(r.name, r.cat); }
function launchPick(name: string, cat: Cat): void { openAssistant({ pickObj: { name, reason: '', iced: /glacé|cold|bubble/i.test(name), color: COLOR_OF[cat], cat }, door: 'rituel' }); }

function Stepper({ label, unit, value, step, onChange }: { label: string; unit: string; value: number; step: number; onChange: (v: number) => void }) {
  return (
    <div class="rc-step" role="group" aria-label={label}>
      <span class="rc-step-l">{label} ({unit})</span>
      <button class="press rc-sb" aria-label={`Moins de ${label.toLowerCase()}`} disabled={value <= 0} onClick={() => onChange(Math.max(0, Math.round((value - step) * 10) / 10))}>−</button>
      <b class="rc-step-v">{String(value).replace('.', ',')} {unit}</b>
      <button class="press rc-sb" aria-label={`Plus de ${label.toLowerCase()}`} onClick={() => onChange(Math.round((value + step) * 10) / 10)}>+</button>
    </div>
  );
}

interface Row { id: string; name: string; fam: string; color: string; src: string; missing: string[]; kind: 'preset' | 'pour' | 'mine'; r?: Recipe; p?: PourRecipe; m?: MyRecipe }
const Chevron = ({ open }: { open: boolean }) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--sub)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style={`flex:none;transform:${open ? 'rotate(180deg)' : 'none'}`}><path d="M6 9l6 6 6-6" /></svg>;

export function Recipes() {
  const [raw] = useKv<GearState>('gear', defaultGear());
  const g = migrateGear(raw);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [timers, setTimers] = useKv<LongTimer[]>('timers', []);
  const [mine, setMine] = useKv<MyRecipe[]>('myrecipes', []);
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const [msg, setMsg] = useState<{ id: string; t: string } | null>(null);
  const [pour, setPour] = useState<PourRecipe | null>(null);
  const [guide, setGuide] = useState<Tutorial | null>(null);
  const [draft, setDraft] = useState<MyRecipe | null>(null);
  const [fam, setFamState] = useState<Fam>(readFam);
  const setFam = (f: Fam) => { setFamState(f); setOpen(null); setMsg(null); try { localStorage.setItem(FAM_KEY, f); } catch { /* indisponible */ } };
  const [amt, setAmt] = useState<Record<string, Amounts>>({});
  const [pam, setPam] = useState<Record<string, { coffeeG: number; waterG: number }>>({});
  const editorRef = useRef<HTMLDivElement>(null);

  const amountsOf = (r: Recipe): Amounts | undefined => {
    if (!r.amounts) return undefined;
    const base = { ...r.amounts };
    if (base.coffeeG !== undefined && (r.cat === 'espresso' || r.cat === 'latte')) base.coffeeG = g.baskets[g.basket]?.[0] ?? base.coffeeG;
    return { ...base, ...amt[r.id] };
  };
  const pourOf = (p: PourRecipe) => { const v = pam[p.id]; return v ? scalePour(p, v.coffeeG, v.waterG) : p; };

  const rows: Row[] = [];
  for (const { r, s } of listRecipes('tout', g.own, false)) rows.push({ id: r.id, name: r.name, fam: r.family === 'the' ? 'Chai et thé' : 'Café', color: `var(${r.color})`, src: '', missing: s.missing, kind: 'preset', r });
  for (const p of POUROVERS) rows.push({ id: `pour-${p.id}`, name: p.name, fam: 'Filtre', color: 'var(--fil)', src: `Source : ${p.source.split(',')[0].replace(/ \(.*/, '')}`, missing: recipeStatus({ ...POUR_NEEDS } as unknown as Recipe, g.own).missing, kind: 'pour', p });
  for (const m of mine) rows.push({ id: `mine-${m.id}`, name: m.name, fam: 'Mes recettes', color: `var(--${COLOR_OF[m.cat ?? 'autre']})`, src: `Ma recette · ${m.steps.length} étape${m.steps.length > 1 ? 's' : ''}`, missing: [], kind: 'mine', m });
  const inFam = (x: Row) => fam === 'tout' || (fam === 'cafe' && (x.kind === 'pour' || (x.kind === 'preset' && x.r!.family === 'cafe'))) || (fam === 'the' && x.kind === 'preset' && x.r!.family === 'the') || (fam === 'ver' && x.kind === 'pour') || (fam === 'perso' && x.kind === 'mine');
  const shown = rows.filter((x) => inFam(x) && (!only || x.missing.length === 0));

  const note = (id: string, t: string) => setMsg({ id, t });
  const logPreset = async (r: Recipe) => {
    const dose = DOSE_OF[r.id] ? g.doses[DOSE_OF[r.id]] : undefined;
    const a = amountsOf(r);
    await saveEntry(db, recipeEntry(r, a, defaultBean(beans, a?.coffeeG ?? dose ?? 0), dose, Date.now()));
    note(r.id, `${r.name} enregistré dans le carnet.`);
  };
  const logPour = async (p: PourRecipe, id: string) => { await saveEntry(db, pourEntry(p.name, p.coffeeG, defaultBean(beans, p.coffeeG), Date.now())); note(id, `${p.name} enregistré dans le carnet.`); };
  const logMine = async (m: MyRecipe, id: string) => { await saveEntry(db, myRecipeEntry(m, defaultBean(beans, g.baskets[g.basket]?.[0] ?? 18), { basket: g.baskets[g.basket], v60: g.doses.v60 }, Date.now())); note(id, `${m.name} enregistré dans le carnet.`); };
  const copyPour = (p: PourRecipe, id: string) => {
    const q = pourOf(p); const cum = cumulative(q);
    const m: MyRecipe = { id: String(Date.now()), name: `${p.name} (copie)`, createdAt: Date.now(), cat: 'filtre', steps: [{ text: `Quantités : café ${q.coffeeG} g, eau ${q.waterG} g.` }, ...q.steps.map((s, i) => ({ text: `${s.name ?? s.label} : verse ${s.addG} g, jusqu’à ${cum[i]} g.` }))] };
    setMine([...mine, m]); note(id, `Copie de ${p.name} ajoutée à Mes recettes.`);
  };
  const saveDraft = () => { const c = draft && cleanRecipe(draft); if (!c) return; setMine([...mine.filter((r) => r.id !== c.id), c]); setDraft(null); };
  const startDraft = (d: MyRecipe) => { setDraft(d); setTimeout(() => editorRef.current?.scrollIntoView({ block: 'center' }), 50); };

  const body = (x: Row) => {
    const id = x.id;
    const m = msg?.id === id ? msg.t : '';
    if (x.kind === 'preset') {
      const r = x.r!; const a = amountsOf(r);
      const setA = (p: Partial<Amounts>) => setAmt({ ...amt, [r.id]: { ...a, ...p } });
      return (
        <div class="rc-body">
          <button class="press rc-main" onClick={() => launchRecipe(r, a)}>Lancer avec l’assistant</button>
          <div class="rc-two">
            <button class="press rc-sec" onClick={() => void logPreset(r)}>Juste enregistrer</button>
            {r.art && <button class="press rc-sec" onClick={() => setGuide(ART.find((t) => t.id === r.art)!)}>Guide du geste</button>}
          </div>
          {m && <div class="rc-msg" role="status">{m}</div>}
          <ol class="recipe-steps">{r.steps.map((t) => <li>{t}</li>)}</ol>
          {r.id === 'cold' && (
            <div class="my-fields">
              <div class="muted small">Minuteur : la recette dit 12 à 16 h au frais. Il se retrouve sur l’accueil ; l’app ne sonne pas si elle est fermée.</div>
              <div class="hscroll scr chips">{[12, 14, 16].map((h) => <button class="chip" onClick={() => setTimers([...timers, startTimer('Cold brew', h, Date.now())])}>Lancer {h} h</button>)}</div>
            </div>
          )}
          {a && (
            <>
              <div class="rc-cap">À TA FAÇON</div>
              {a.coffeeG !== undefined && <Stepper label="Café" unit="g" value={a.coffeeG} step={1} onChange={(v) => setA({ coffeeG: v })} />}
              {a.milkMl !== undefined && <Stepper label="Lait" unit="ml" value={a.milkMl} step={10} onChange={(v) => setA({ milkMl: v })} />}
              {a.syrupMl !== undefined && <Stepper label="Sirop" unit="ml" value={a.syrupMl} step={5} onChange={(v) => setA({ syrupMl: v })} />}
            </>
          )}
          <div class="muted small" style="margin-top:8px">À côté : <b style="color:var(--tx)">{r.pastry}</b></div>
          <button class="press rc-sec rc-dup" onClick={() => { setMine([...mine, duplicateRecipe(r, a, Date.now())]); note(id, `Copie de ${r.name} ajoutée à Mes recettes.`); }}><Dup />Dupliquer dans Mes recettes</button>
        </div>
      );
    }
    if (x.kind === 'pour') {
      const p = x.p!; const q = pourOf(p);
      const set = (c: number, w: number) => setPam({ ...pam, [p.id]: { coffeeG: c, waterG: w } });
      return (
        <div class="rc-body">
          <button class="press rc-main" onClick={() => setPour(q)}>Lancer avec l’assistant</button>
          <div class="rc-two">
            <button class="press rc-sec" aria-label={`Juste enregistrer ${p.name}`} onClick={() => void logPour(q, id)}>Juste enregistrer</button>
            <button class="press rc-sec" onClick={() => setGuide(pourGuide(p.gesture))}>Guide du geste</button>
          </div>
          {m && <div class="rc-msg" role="status">{m}</div>}
          <div class="rc-cap">À TA FAÇON</div>
          <Stepper label="Café" unit="g" value={q.coffeeG} step={1} onChange={(v) => set(Math.max(1, v), q.waterG)} />
          <Stepper label="Eau" unit="g" value={q.waterG} step={10} onChange={(v) => set(q.coffeeG, Math.max(10, v))} />
          <div class="muted small" style="margin-top:6px">{p.note}</div>
          <button class="press rc-sec rc-dup" onClick={() => copyPour(p, id)}><Dup />Dupliquer dans Mes recettes</button>
        </div>
      );
    }
    const mm = x.m!;
    return (
      <div class="rc-body">
        <button class="press rc-main" onClick={() => launchPick(mm.name, mm.cat ?? 'autre')}>Lancer avec l’assistant</button>
        <div class="rc-two">
          <button class="press rc-sec" onClick={() => void logMine(mm, id)}>Juste enregistrer</button>
          <button class="press rc-sec" onClick={() => { startDraft({ ...mm, steps: mm.steps.map((s) => ({ ...s })) }); setOpen(null); }}>Modifier</button>
        </div>
        {m && <div class="rc-msg" role="status">{m}</div>}
        <MyBody r={mm} />
        <div class="rc-two" style="margin-top:10px">
          <button class="press rc-sec" onClick={() => { setMine([...mine, { ...mm, id: String(Date.now()), name: `${mm.name} (copie)`, createdAt: Date.now(), steps: mm.steps.map((s) => ({ ...s })) }]); note(id, `Copie de ${mm.name} ajoutée à Mes recettes.`); }}>Dupliquer</button>
          <button class="press rc-sec" onClick={() => setMine(mine.filter((r) => r.id !== mm.id))}>Supprimer</button>
        </div>
      </div>
    );
  };

  return (
    <>
      <div class="rc-chips"><div class="hscroll scr chips" role="group" aria-label="Filtres">
        {FAMS.map(([f, l]) => <button class="chip press" aria-pressed={fam === f} onClick={() => setFam(f)}>{l}</button>)}
      </div><div class="rc-fade" aria-hidden="true" /></div>
      <div class="rc-hint">Ce qui manque est indiqué, jamais bloquant : tu peux tout lancer.</div>
      <div class="syrup-row"><span class="grow"><b>Seulement ce que je peux faire</b><span class="muted small">Sur demande : sinon tout reste lançable</span></span><Switch checked={only} onChange={setOnly} label="Seulement ce que je peux faire" /></div>
      <div class="rc-list">
        {shown.map((x) => {
          const isOpen = open === x.id;
          return (
            <div class="card entry rc-card" style={`border-left-color:${x.color}`}>
              <button class="rc-head" aria-expanded={isOpen} onClick={() => { setOpen(isOpen ? null : x.id); setMsg(null); }}>
                <span class="grow">
                  <span class="hd entry-name rc-name">{x.name}</span>
                  <span class="rc-meta">
                    <span class="rc-fam"><i style={`background:${x.color}`} />{x.fam}</span>
                    <span class="rc-st" style={`color:${x.missing.length ? 'var(--esp-t)' : 'var(--fil-t)'}`}>{x.missing.length ? `Manque : ${x.missing.map(toolName).join(', ')}` : 'Prêt'}</span>
                  </span>
                  {x.src && <span class="rc-src">{x.src}</span>}
                </span>
                <Chevron open={isOpen} />
              </button>
              {isOpen && body(x)}
            </div>
          );
        })}
      </div>
      {shown.length === 0 && <div class="empty-note">{fam === 'perso' ? 'Crée tes propres étapes : moudre et faire mousser le lait en même temps, avec un chrono si tu veux.' : 'Rien de faisable avec ce matériel. Coche des outils dans Matériel, ou désactive le filtre.'}</div>}
      <div ref={editorRef}>
        {!draft && <button class="press rc-sec rc-create" onClick={() => startDraft({ id: String(Date.now()), name: '', createdAt: Date.now(), steps: [{ text: '' }] })}>Créer ma recette</button>}
        {draft && <MyEditor draft={draft} setDraft={setDraft} onSave={saveDraft} />}
      </div>
      {pour && <PourRunner r={pour} onClose={() => setPour(null)} onSave={async (q) => { await saveEntry(db, pourEntry(q.name, q.coffeeG, defaultBean(beans, q.coffeeG), Date.now())); }} />}
      {guide && <TutorialView t={guide} onClose={() => setGuide(null)} />}
    </>
  );
}

const Dup = () => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3" /><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" /></svg>;
