import { useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { defaultGear, GEAR_CATS, migrateGear, type GearState } from '../../data/gear';
import { RECIPES, recipeStatus } from '../../data/recipes';
import { Switch } from '../../components/Controls';
import { MyRecipes } from './MyRecipes';
import { startTimer, type LongTimer } from '../../domain/longtimer';
import { now } from '../../state';
import { POUROVERS, type PourRecipe } from '../../data/pourover';
import { PourRunner } from './PourRunner';
import { db, useLive } from '../../state';
import { saveEntry } from '../../db/ops';
import { defaultBean, pourEntry } from '../../domain/prepare';

const toolName = (() => { const m = new Map<string, string>(); for (const c of GEAR_CATS) for (const i of c.items) m.set(i.id, i.name); return (id: string) => m.get(id) ?? id; })();

export function Recipes() {
  const [raw] = useKv<GearState>('gear', defaultGear());
  const g = migrateGear(raw);
  const [only, setOnly] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [timers, setTimers] = useKv<LongTimer[]>('timers', []);
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const [logged, setLogged] = useState('');
  const [pour, setPour] = useState<PourRecipe | null>(null);
  const [fam, setFam] = useState<'cafe' | 'the'>('cafe');
  const rows = RECIPES.filter((r) => r.family === fam).map((r) => ({ r, s: recipeStatus(r, g.own) })).filter((x) => !only || x.s.can);
  return (
    <>
      <div class="hscroll scr chips">
        <button class="chip" aria-pressed={fam === 'cafe'} onClick={() => setFam('cafe')}>Café</button>
        <button class="chip" aria-pressed={fam === 'the'} onClick={() => setFam('the')}>Chai et thé</button>
      </div>
      <div class="syrup-row"><span class="grow"><b>Seulement ce que je peux faire</b><span class="muted small">Selon ton matériel</span></span><Switch checked={only} onChange={setOnly} label="Seulement ce que je peux faire" /></div>
      <div class="card list">
        {rows.map(({ r, s }) => (
          <div class="entry">
            <button class="entry-row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
              <span class="recipe-dot" style={`background:var(${r.color})`} />
              <span class="grow"><span class="hd entry-name">{r.name}</span><span class="muted small">{r.summary}</span></span>
              <span class={`recipe-flag ${s.can ? 'ok' : ''}`}>{s.can ? 'Possible' : 'Manque ' + toolName(s.missing[0])}</span>
            </button>
            {open === r.id && (
              <div class="entry-detail">
                <ol class="recipe-steps">{r.steps.map((t) => <li>{t}</li>)}</ol>
                {r.id === 'cold' && (
                  <div class="my-fields">
                    <div class="muted small">Minuteur : la recette dit 12 à 16 h au frais. Il se retrouve sur l’accueil ; l’app ne sonne pas si elle est fermée.</div>
                    <button class="btn btn-secondary small-btn" onClick={async () => { await saveEntry(db, { at: Date.now(), drink: 'Cold brew', cat: 'filtre', where: 'home', beanId: defaultBean(beans, g.doses.cold)?.id, doseG: defaultBean(beans, g.doses.cold) ? g.doses.cold : undefined }); setLogged('Cold brew'); }}>Juste enregistrer</button>
                    <div class="hscroll scr chips">{[12, 14, 16].map((h) => <button class="chip" onClick={() => setTimers([...timers, startTimer('Cold brew', h, Date.now())])}>Lancer {h} h</button>)}</div>
                  </div>
                )}
                <div class="muted small">À côté : <b style="color:var(--tx)">{r.pastry}</b></div>
              </div>
            )}
          </div>
        ))}
      </div>
      {fam === 'cafe' && (
        <section class="block">
          <div class="block-head"><h2>Filtre à versements</h2></div>
          {logged && <p class="muted small" role="status">« {logged} » enregistré au carnet ; le stock est décompté.</p>}
          <div class="card list">{POUROVERS.map((p) => (
            <div class="entry"><div class="entry-row">
              <span class="recipe-dot" style="background:var(--fil)" />
              <button class="grow" style="text-align:left" onClick={() => setPour(p)}><span class="hd entry-name">{p.name}</span><span class="muted small" style="display:block">{p.coffeeG} g · {p.waterG} g d’eau · {p.source.split(',')[0]}</span></button>
              <button class="btn btn-secondary small-btn" aria-label={`Juste enregistrer ${p.name}`} onClick={async () => { await saveEntry(db, pourEntry(p.name, p.coffeeG, defaultBean(beans, p.coffeeG), Date.now())); setLogged(p.name); }}>Juste enregistrer</button>
            </div></div>
          ))}</div>
        </section>
      )}
      {pour && <PourRunner r={pour} onClose={() => setPour(null)} onSave={async () => { await saveEntry(db, pourEntry(pour.name, pour.coffeeG, defaultBean(beans, pour.coffeeG), Date.now())); }} />}
      <MyRecipes />
      {rows.length === 0 && <div class="empty-note">Rien de faisable avec ce matériel. Coche des outils dans Matériel.</div>}
    </>
  );
}
