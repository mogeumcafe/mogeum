import type { Entry } from './types';

export const TASTES = ['acide', 'amer', 'sucré', 'équilibré', 'aqueux', 'astringent'] as const;
export type Taste = (typeof TASTES)[number];

export interface Advice { change: string; why: string }

/**
 * Règles locales d'un espresso : un seul paramètre à la fois, jamais de conclusion sans ressenti ni temps.
 * Retourne null quand les données ne suffisent pas.
 */
export function dialIn(e: Pick<Entry, 'cat' | 'timeS' | 'doseG' | 'yieldG' | 'taste'>): Advice | null {
  if (e.cat !== 'espresso' && e.cat !== 'latte') return null;
  const t = e.taste ?? [];
  const sour = t.includes('acide') || t.includes('aqueux');
  const bitter = t.includes('amer') || t.includes('astringent');
  if (t.includes('équilibré') && !sour && !bitter) return { change: 'Ne change rien', why: 'Le ressenti est équilibré : note ces réglages comme point de départ.' };
  const long = (e.timeS ?? 0) > 32, quick = e.timeS !== undefined && e.timeS < 20;
  if (sour && !bitter && long) return { change: 'Ne change pas la mouture : vérifie la distribution et le tassage', why: `Acide malgré ${e.timeS} s : un shot déjà long et acide vient souvent d’un canal (eau qui passe par un chemin), pas d’une mouture trop grosse.` };
  if (bitter && !sour && quick) return { change: 'Vérifie la fraîcheur du café et la température de l’eau', why: `Amer en seulement ${e.timeS} s : une mouture plus grosse accélérerait encore le shot ; le café éventé ou très foncé est plus probable.` };
  if (sour && !bitter) return { change: 'Mouture plus fine d’un cran', why: `Acide ou aqueux${e.timeS ? ` en ${e.timeS} s` : ''} : l’extraction est probablement courte.` };
  if (bitter && !sour) return { change: 'Mouture plus grosse d’un cran', why: `Amer ou astringent${e.timeS ? ` en ${e.timeS} s` : ''} : l’extraction est probablement trop poussée.` };
  if (sour && bitter) return { change: 'Vérifie la régularité de la mouture et la distribution', why: 'Acide et amer à la fois : souvent un canal ou une mouture irrégulière, pas un simple réglage.' };
  if (e.timeS && e.timeS < 20) return { change: 'Mouture plus fine d’un cran', why: `${e.timeS} s : en dessous de la fenêtre de 25 à 30 s.` };
  if (e.timeS && e.timeS > 35) return { change: 'Mouture plus grosse d’un cran', why: `${e.timeS} s : au-dessus de la fenêtre de 25 à 30 s.` };
  return null;
}

/** Prompt à copier pour une IA de son choix : rien n'est envoyé par l'app. */
export function buildPrompt(e: Entry, beanName?: string): string {
  const parts = [
    `Je prépare un ${e.drink.toLowerCase()}${beanName ? ` avec ${beanName}` : ''}.`,
    e.doseG ? `Dose ${e.doseG} g` : '', e.yieldG ? `sortie ${e.yieldG} g` : '', e.timeS ? `temps ${e.timeS} s` : '', e.grind ? `mouture ${e.grind}` : ''
  ].filter(Boolean);
  const taste = e.taste?.length ? `Ressenti : ${e.taste.join(', ')}.` : 'Ressenti : non noté.';
  return `${parts[0]}${parts.length > 1 ? ' ' + parts.slice(1).join(', ') + '.' : ''}\n${taste}\nPropose UN seul paramètre à changer pour le prochain essai, et explique pourquoi en une phrase. Ne conclus rien avec si peu d’essais.`;
}
