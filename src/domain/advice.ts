import type { Entry } from './types';

export const TASTES = ['acide', 'amer', 'sucré', 'équilibré', 'aqueux', 'astringent'] as const;
export type Taste = (typeof TASTES)[number];

export interface Advice { change: string; why: string }

/**
 * Règles locales d'un espresso : un seul paramètre à la fois, jamais de conclusion sans ressenti ni temps.
 * Retourne null quand les données ne suffisent pas.
 */
export function dialIn(e: Pick<Entry, 'cat' | 'timeS' | 'doseG' | 'yieldG' | 'taste'> & { basket?: string }): Advice | null {
  const r = dialInCore(e);
  // Un panier pressurisé masque l'effet de la mouture : on ne conseille alors pas de la changer d'un cran.
  if (r && (e.basket === 'dp' || e.basket === 'sp') && /^Mouture plus/.test(r.change)) return { change: 'Panier pressurisé : ajuste plutôt la dose ou la sortie', why: `${r.why} Un panier pressurisé masque l’effet de la mouture.` };
  return r;
}

function dialInCore(e: Pick<Entry, 'cat' | 'timeS' | 'doseG' | 'yieldG' | 'taste'>): Advice | null {
  if (e.cat !== 'espresso' && e.cat !== 'latte') return null;
  const t = e.taste ?? [];
  const acid = t.includes('acide'), watery = t.includes('aqueux');
  const sour = acid || watery;
  const bitter = t.includes('amer') || t.includes('astringent');
  if (t.includes('équilibré') && !sour && !bitter) return { change: 'Ne change rien', why: 'Le ressenti est équilibré : note ces réglages comme point de départ.' };
  const long = (e.timeS ?? 0) > 32, quick = e.timeS !== undefined && e.timeS < 20;
  // Aqueux = peu concentré : c'est le ratio qui bouge d'abord, pas la mouture.
  if (watery && !acid && !bitter) return { change: 'Raccourcis un peu la sortie (ratio plus court)', why: `Aqueux${e.timeS ? ` en ${e.timeS} s` : ''} : le shot est peu concentré. Une sortie plus courte le concentre ; la mouture vient ensuite.` };
  if (sour && !bitter && long) return { change: 'Ne change pas la mouture : essaie une sortie un peu plus longue', why: `Acide malgré ${e.timeS} s : le temps est déjà long, l'extraction se joue plutôt sur le ratio. Si le débit est irrégulier, vérifie aussi la distribution.` };
  if (bitter && !sour && quick) return { change: 'Vérifie d’abord la distribution et le tassage', why: `Amer ou astringent en seulement ${e.timeS} s : un shot rapide et astringent est le signe classique d’un canal. Vérifie ensuite la fraîcheur du café.` };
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
