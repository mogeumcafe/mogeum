import { useEffect, useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { cleanRecipe, fmtTimer, groupSteps, type MyRecipe, type MyStep } from '../../domain/myrecipes';
import { Switch } from '../../components/Controls';

/** Signal de fin de chrono : bip doux (WebAudio) + flash plein écran. La vibration n'existe pas sur iPhone en PWA. */
function signal() {
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx(); const o = ctx.createOscillator(); const g = ctx.createGain();
    o.frequency.value = 660; g.gain.value = 0.12; o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.35);
  } catch { /* son indisponible */ }
  const f = document.createElement('div'); f.className = 'flash-fx'; document.body.appendChild(f); setTimeout(() => f.remove(), 700);
}

function StepTimer({ s }: { s: number }) {
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    if (left == null || left <= 0) return;
    const id = setTimeout(() => { if (left - 1 === 0) signal(); setLeft(left - 1); }, 1000);
    return () => clearTimeout(id);
  }, [left]);
  return <button class="btn btn-secondary small-btn" onClick={() => setLeft(left == null || left <= 0 ? s : null)}>{left == null ? `Chrono ${fmtTimer(s)}` : left > 0 ? `${left} s · arrêter` : 'Terminé · relancer'}</button>;
}

export function MyRecipes() {
  const [list, setList] = useKv<MyRecipe[]>('myrecipes', []);
  const [draft, setDraft] = useState<MyRecipe | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const setStep = (i: number, p: Partial<MyStep>) => draft && setDraft({ ...draft, steps: draft.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  const save = () => { const c = draft && cleanRecipe(draft); if (!c) return; setList([...list.filter((r) => r.id !== c.id), c]); setDraft(null); };
  return (
    <section class="block">
      <div class="block-head"><h2>Mes recettes</h2><button class="btn btn-secondary small-btn" onClick={() => setDraft({ id: String(Date.now()), name: '', createdAt: Date.now(), steps: [{ text: '' }] })}>Créer ma recette</button></div>
      {draft && (
        <div class="card pad my-editor">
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
                  <button class="btn btn-secondary small-btn" onClick={() => { setDraft({ ...r }); setOpen(null); }}>Modifier</button>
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
