import { useEffect, useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { db, useLive } from '../../state';
import { saveEntry } from '../../db/ops';
import { defaultBean } from '../../domain/prepare';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { cleanRecipe, fmtTimer, groupSteps, myRecipeEntry, type MyRecipe, type MyStep } from '../../domain/myrecipes';
import { signal } from '../../components/signal';
import { useWakeLock } from '../../components/wakeLock';
import { Switch } from '../../components/Controls';

function StepTimer({ s }: { s: number }) {
  const [endAt, setEndAt] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState(Date.now());
  useWakeLock(endAt !== null && nowMs < endAt);
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => { const n = Date.now(); setNowMs(n); if (n >= endAt) { clearInterval(id); signal(); } }, 250);
    return () => clearInterval(id);
  }, [endAt]);
  const left = endAt === null ? null : Math.max(0, Math.ceil((endAt - nowMs) / 1000));
  return <button class="btn btn-secondary small-btn" onClick={() => { setNowMs(Date.now()); setEndAt(left === null || left <= 0 ? Date.now() + s * 1000 : null); }}>{left === null ? `Chrono ${fmtTimer(s)}` : left > 0 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · arrêter` : 'Terminé · relancer'}</button>;
}

export function MyRecipes() {
  const [list, setList] = useKv<MyRecipe[]>('myrecipes', []);
  const [draft, setDraft] = useState<MyRecipe | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [logged, setLogged] = useState('');
  const [rawGear] = useKv<GearState>('gear', defaultGear());
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const setStep = (i: number, p: Partial<MyStep>) => draft && setDraft({ ...draft, steps: draft.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const save = () => { const c = draft && cleanRecipe(draft); if (!c) return; setList([...list.filter((r) => r.id !== c.id), c]); setDraft(null); };
  return (
    <section class="block">
      <div class="block-head"><h2>Mes recettes</h2><button class="btn btn-secondary small-btn" onClick={() => setDraft({ id: String(Date.now()), name: '', createdAt: Date.now(), steps: [{ text: '' }] })}>Créer ma recette</button></div>
      {draft && (
        <div class="card pad my-editor">
          <div class="hscroll scr chips" role="group" aria-label="Type de la recette">{([['espresso', 'Espresso'], ['latte', 'Latte…'], ['filtre', 'Filtre'], ['autre', 'Autre']] as const).map(([c, l]) => <button class="chip" aria-pressed={(draft.cat ?? 'autre') === c} onClick={() => setDraft({ ...draft, cat: c })}>{l}</button>)}</div>
          <input class="my-input" aria-label="Nom de la recette" placeholder="Nom (ex. Latte maison)" value={draft.name} onInput={(e) => setDraft({ ...draft, name: (e.target as HTMLInputElement).value })} />
          {draft.steps.map((s, i) => (
            <div class="my-step">
              <input class="my-input" aria-label={`Étape ${i + 1}`} placeholder={`Étape ${i + 1}`} value={s.text} onInput={(e) => setStep(i, { text: (e.target as HTMLInputElement).value })} />
              <div class="my-opts">
                {i > 0 && <label class="muted small my-par"><Switch checked={!!s.withPrev} onChange={(v) => setStep(i, { withPrev: v })} label={`Étape ${i + 1} en même temps que la précédente`} />en même temps que l’étape précédente</label>}
                <label class="muted small">Chrono (s, optionnel) <input class="my-num" inputMode="numeric" aria-label={`Chrono étape ${i + 1}`} value={s.timerS ?? ''} onInput={(e) => { const n = parseInt((e.target as HTMLInputElement).value, 10); setStep(i, { timerS: Number.isFinite(n) && n > 0 ? n : undefined }); }} /></label>
              </div>
            </div>
          ))}
          <div class="detail-actions">
            <button class="btn btn-secondary small-btn" onClick={() => setDraft({ ...draft, steps: [...draft.steps, { text: '' }] })}>+ Étape</button>
            <button class="btn btn-secondary small-btn" onClick={() => setDraft(null)}>Annuler</button>
            <button class="btn btn-primary small-btn" onClick={save}>Enregistrer la recette</button>
          </div>
        </div>
      )}
      <div class="card list">
        {list.map((r) => (
          <div class="entry">
            <button class="entry-row" aria-expanded={open === r.id} onClick={() => setOpen(open === r.id ? null : r.id)}>
              <span class="recipe-dot" style="background:var(--ac)" />
              <span class="grow"><span class="hd entry-name">{r.name}</span><span class="muted small">{r.steps.length} étape{r.steps.length > 1 ? 's' : ''}</span></span>
            </button>
            {open === r.id && (
              <div class="entry-detail">
                {groupSteps(r.steps).map((g, gi) => (
                  <div class={`my-group ${g.length > 1 ? 'par' : ''}`}>
                    {g.length > 1 && <div class="muted tiny">En même temps</div>}
                    {g.map((s) => <div class="my-run"><span class="grow">{gi + 1}. {s.text}</span>{s.timerS ? <StepTimer s={s.timerS} /> : null}</div>)}
                  </div>
                ))}
                <div class="detail-actions">
                  <button class="btn btn-primary small-btn" disabled={logged === r.id} onClick={async () => { const g = migrateGear(rawGear); await saveEntry(db, myRecipeEntry(r, defaultBean(beans, g.baskets[g.basket]?.[0] ?? 18), { basket: g.baskets[g.basket], v60: g.doses.v60 }, Date.now())); setLogged(r.id); }}>{logged === r.id ? 'Enregistré' : 'Enregistrer sans suivre'}</button>
                  <button class="btn btn-secondary small-btn" onClick={() => { setDraft({ ...r }); setOpen(null); }}>Modifier</button>
                  <button class="btn btn-secondary small-btn" onClick={() => setList([...list, { ...r, id: String(Date.now()), name: `${r.name} (copie)`, createdAt: Date.now(), steps: r.steps.map((x) => ({ ...x })) }])}>Dupliquer</button>
                  <button class="btn btn-secondary small-btn" onClick={() => setList(list.filter((x) => x.id !== r.id))}>Supprimer</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
      {list.length === 0 && !draft && <p class="muted small">Crée tes propres étapes : moudre et faire mousser le lait en même temps, avec un chrono si tu veux.</p>}
    </section>
  );
}
