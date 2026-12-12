import { useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { defaultGear, GEAR_CATS, migrateGear, type GearState } from '../../data/gear';
import { duplicateRecipe, listRecipes, recipeEntry, type Amounts, type Recipe } from '../../data/recipes';
import { Switch } from '../../components/Controls';
import { MyRecipes } from './MyRecipes';
import { startTimer, type LongTimer } from '../../domain/longtimer';
import type { MyRecipe } from '../../domain/myrecipes';
import { POUROVERS, type PourRecipe } from '../../data/pourover';
import { ART, pourGuide } from '../../data/tutorials';
import { PourRunner } from './PourRunner';
import { TutorialView } from '../prepare/Tutorial';
import { db, useLive, prepareOpen, openAssistant } from '../../state';
import { saveEntry } from '../../db/ops';
import { defaultBean, pourEntry } from '../../domain/prepare';

const toolName = (() => { const m = new Map<string, string>(); for (const c of GEAR_CATS) for (const i of c.items) m.set(i.id, i.name); return (id: string) => m.get(id) ?? id; })();

type Fam = 'tout' | 'cafe' | 'the';
const FAM_KEY = 'mogeum-recipes-fam';
const readFam = (): Fam => { try { const v = localStorage.getItem(FAM_KEY); return v === 'cafe' || v === 'the' ? v : 'tout'; } catch { return 'tout'; } };
/** Outil de dose (réglages de matériel) d'une recette de café, quand il existe. */
const DOSE_OF: Record<string, string> = { v60: 'v60', kalitawave: 'kalita', moka: 'moka', piston: 'piston', aero: 'aero', chemex: 'chemex', cold: 'cold' };

/**
 * Point d'appel unique pour « Lancer avec l'assistant ». Pour l'instant : ouvre la feuille Préparer
 * (la recette n'y est pas encore reconnue, on part de la première suggestion). À rediriger vers l'assistant.
 */
export function launchRecipe(r: Recipe, _amounts?: Amounts): void { openAssistant({ pickObj: { name: r.name, reason: '', iced: /glacé|cold|bubble/i.test(r.name), color: ({ latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' } as const)[r.cat], cat: r.cat }, door: 'rituel' }); }

function Stepper({ label, unit, value, step, onChange }: { label: string; unit: string; value: number; step: number; onChange: (v: number) => void }) {
  return (
    <div class="my-opts" role="group" aria-label={label}>
      <span class="grow small">{label}</span>
      <button class="btn btn-secondary small-btn" aria-label={`Moins de ${label.toLowerCase()}`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))}>−</button>
      <b style="min-width:64px;text-align:center">{value} {unit}</b>
      <button class="btn btn-secondary small-btn" aria-label={`Plus de ${label.toLowerCase()}`} onClick={() => onChange(value + step)}>+</button>
    </div>
  );
}

export function Recipes() {
  const [raw] = useKv<GearState>('gear', defaultGear());
  const g = migrateGear(raw);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [timers, setTimers] = useKv<LongTimer[]>('timers', []);
  const [mine, setMine] = useKv<MyRecipe[]>('myrecipes', []);
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const [logged, setLogged] = useState('');
  const [pour, setPour] = useState<PourRecipe | null>(null);
  const [guide, setGuide] = useState<ReturnType<typeof pourGuide> | null>(null);
  const [fam, setFamState] = useState<Fam>(readFam);
  const setFam = (f: Fam) => { setFamState(f); try { localStorage.setItem(FAM_KEY, f); } catch { /* indisponible */ } };
  const [amt, setAmt] = useState<Record<string, Amounts>>({});
  const amountsOf = (r: Recipe): Amounts | undefined => {
    if (!r.amounts) return undefined;
    const base = { ...r.amounts };
    if (base.coffeeG !== undefined && (r.cat === 'espresso' || r.cat === 'latte')) base.coffeeG = g.baskets[g.basket]?.[0] ?? base.coffeeG;
    return { ...base, ...amt[r.id] };
  };
  const rows = listRecipes(fam, g.own, only);
  const log = async (r: Recipe) => {
    const dose = DOSE_OF[r.id] ? g.doses[DOSE_OF[r.id]] : undefined;
    const a = amountsOf(r);
    const bean = defaultBean(beans, a?.coffeeG ?? dose ?? 0);
    await saveEntry(db, recipeEntry(r, a, bean, dose, Date.now()));
    setLogged(r.name);
  };
  return (
    <>
      <div class="hscroll scr chips">
        {([['tout', 'Tout'], ['cafe', 'Café'], ['the', 'Chai et thé']] as const).map(([f, l]) => <button class="chip" aria-pressed={fam === f} onClick={() => setFam(f)}>{l}</button>)}
      </div>
      <div class="syrup-row"><span class="grow"><b>Seulement ce que je peux faire</b><span class="muted small">Sur demande : sinon tout reste lançable</span></span><Switch checked={only} onChange={setOnly} label="Seulement ce que je peux faire" /></div>
      {logged && <p class="muted small" role="status">« {logged} » enregistré au carnet.</p>}
      <div class="card list">
        {rows.map(({ r, s }) => {
          const a = amountsOf(r);
          const setA = (p: Partial<Amounts>) => setAmt({ ...amt, [r.id]: { ...a, ...p } });
          return (
            <div class="entry">
              <button class="entry-row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
                <span class="recipe-dot" style={`background:var(${r.color})`} />
                <span class="grow"><span class="hd entry-name">{r.name}</span><span class="muted small">{r.summary}</span></span>
                <span class={`recipe-flag ${s.can ? 'ok' : ''}`}>{s.can ? 'Possible' : 'Manque ' + s.missing.map(toolName).join(', ')}</span>
              </button>
              {open === r.id && (
                <div class="entry-detail">
                  <ol class="recipe-steps">{r.steps.map((t) => <li>{t}</li>)}</ol>
                  {a && (
                    <div class="my-fields">
                      <div class="muted small"><b style="color:var(--tx)">À ta façon</b> : règle les quantités, elles servent à l’enregistrement et à la copie.</div>
                      {a.coffeeG !== undefined && <Stepper label="Café" unit="g" value={a.coffeeG} step={1} onChange={(v) => setA({ coffeeG: v })} />}
                      {a.milkMl !== undefined && <Stepper label="Lait" unit="ml" value={a.milkMl} step={10} onChange={(v) => setA({ milkMl: v })} />}
                      {a.syrupMl !== undefined && <Stepper label="Sirop" unit="ml" value={a.syrupMl} step={5} onChange={(v) => setA({ syrupMl: v })} />}
                    </div>
                  )}
                  {r.id === 'cold' && (
                    <div class="my-fields">
                      <div class="muted small">Minuteur : la recette dit 12 à 16 h au frais. Il se retrouve sur l’accueil ; l’app ne sonne pas si elle est fermée.</div>
                      <div class="hscroll scr chips">{[12, 14, 16].map((h) => <button class="chip" onClick={() => setTimers([...timers, startTimer('Cold brew', h, Date.now())])}>Lancer {h} h</button>)}</div>
                    </div>
                  )}
                  <div class="detail-actions">
                    <button class="btn btn-primary small-btn" onClick={() => launchRecipe(r, a)}>Lancer avec l’assistant</button>
                    <button class="btn btn-secondary small-btn" onClick={() => log(r)}>Juste enregistrer</button>
                    {r.art && <button class="btn btn-secondary small-btn" onClick={() => setGuide(ART.find((t) => t.id === r.art)!)}>Guide du geste</button>}
                    <button class="btn btn-secondary small-btn" onClick={() => setMine([...mine, duplicateRecipe(r, a, Date.now())])}>Dupliquer</button>
                  </div>
                  <div class="muted small">À côté : <b style="color:var(--tx)">{r.pastry}</b></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {rows.length === 0 && <div class="empty-note">Rien de faisable avec ce matériel. Coche des outils dans Matériel, ou désactive le filtre.</div>}
      {(fam === 'tout' || fam === 'cafe') && (
        <section class="block">
          <div class="block-head"><h2>Versements</h2></div>
          <div class="card list">{POUROVERS.map((p) => (
            <div class="entry"><div class="entry-row">
              <span class="recipe-dot" style="background:var(--fil)" />
              <span class="grow"><span class="hd entry-name">{p.name}</span><span class="muted small" style="display:block">{p.coffeeG} g · {p.waterG} g d’eau · {p.source.split(',')[0]}</span></span>
            </div>
            <div class="detail-actions">
              <button class="btn btn-primary small-btn" onClick={() => setPour(p)}>Lancer avec l’assistant</button>
              <button class="btn btn-secondary small-btn" aria-label={`Juste enregistrer ${p.name}`} onClick={async () => { await saveEntry(db, pourEntry(p.name, p.coffeeG, defaultBean(beans, p.coffeeG), Date.now())); setLogged(p.name); }}>Juste enregistrer</button>
              <button class="btn btn-secondary small-btn" onClick={() => setGuide(pourGuide(p.gesture))}>Guide du geste</button>
            </div></div>
          ))}</div>
        </section>
      )}
      {pour && <PourRunner r={pour} onClose={() => setPour(null)} onSave={async () => { await saveEntry(db, pourEntry(pour.name, pour.coffeeG, defaultBean(beans, pour.coffeeG), Date.now())); }} />}
      {guide && <TutorialView t={guide} onClose={() => setGuide(null)} />}
      <MyRecipes />
    </>
  );
}
