import { useEffect, useState } from 'preact/hooks';
import { cleanRecipe, fmtTimer, groupSteps, type MyRecipe, type MyStep } from '../../domain/myrecipes';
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

/** Éditeur de « Mes recettes » : type, nom, étapes libres, « en même temps », chrono optionnel par étape. */
export function MyEditor({ draft, setDraft, onSave }: { draft: MyRecipe; setDraft: (d: MyRecipe | null) => void; onSave: () => void }) {
  const setStep = (i: number, p: Partial<MyStep>) => setDraft({ ...draft, steps: draft.steps.map((s, j) => (j === i ? { ...s, ...p } : s)) });
  return (
    <div class="card pad my-editor">
      <h2 class="hd" style="font-size:22px">Ma recette</h2>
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
        <button class="btn btn-primary small-btn" onClick={onSave}>Enregistrer la recette</button>
      </div>
    </div>
  );
}

/** Déroulé d'une recette perso : groupes d'étapes (« en même temps ») et chrono par étape. */
export function MyBody({ r }: { r: MyRecipe }) {
  return (
    <div class="my-body">
      {groupSteps(r.steps).map((g, gi) => (
        <div class={`my-group ${g.length > 1 ? 'par' : ''}`}>
          {g.length > 1 && <div class="muted tiny">En même temps</div>}
          {g.map((s) => <div class="my-run"><span class="grow">{gi + 1}. {s.text}</span>{s.timerS ? <StepTimer s={s.timerS} /> : null}</div>)}
        </div>
      ))}
    </div>
  );
}

export { cleanRecipe };
