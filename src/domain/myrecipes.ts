/** Recettes perso : étapes libres, en parallèle d'une étape précédente, avec un chrono optionnel. */
export interface MyStep { text: string; /** Se fait en même temps que l'étape précédente. */ withPrev?: boolean; /** Chrono optionnel, en secondes. */ timerS?: number }
export interface MyRecipe { id: string; name: string; steps: MyStep[]; createdAt: number }

/** Regroupe les étapes : une étape « en même temps » rejoint le groupe de la précédente. */
export function groupSteps(steps: MyStep[]): MyStep[][] {
  const out: MyStep[][] = [];
  steps.forEach((s, i) => { if (s.withPrev && i > 0 && out.length) out[out.length - 1].push(s); else out.push([s]); });
  return out;
}

/** Nettoie un brouillon : étapes vides retirées, minuterie positive seulement, pas de « en même temps » sur la première. */
export function cleanRecipe(r: MyRecipe): MyRecipe | null {
  const name = r.name.trim();
  const steps = r.steps.map((s) => ({ text: s.text.trim(), withPrev: s.withPrev, timerS: s.timerS && s.timerS > 0 ? Math.round(s.timerS) : undefined })).filter((s) => s.text);
  if (!name || steps.length === 0) return null;
  if (steps[0].withPrev) steps[0].withPrev = false;
  return { ...r, name, steps };
}

export const fmtTimer = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min${s % 60 ? ' ' + String(s % 60).padStart(2, '0') : ''}` : `${s} s`);
