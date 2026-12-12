import type { Bean, Cat, Entry, Syrup } from './types';
import type { Pick } from './contexts';

export interface PrepareState {
  pick: Pick;
  iced: boolean;
  milk: string;
  auto: boolean;
  syrupOn: boolean;
  pastry: string | null;
  dose: number;
  yieldG: number;
  grind: number;
  where: 'home' | 'out';
  place: string;
  price: string;
  pastryPrice: string;
  visitId?: string;
  extra?: Record<string, string>;
  art?: string;
  /** Sachet choisi à la main (sinon le plus pertinent). */
  beanId?: number;
}

const parsePrice = (v: string) => (v.trim() !== '' && Number.isFinite(Number(v.replace(',', '.'))) && Number(v.replace(',', '.')) >= 0 ? Number(v.replace(',', '.')) : undefined);
/** Garde les champs perso remplis seulement. */
export function cleanExtra(x?: Record<string, string>): Record<string, string> | undefined {
  const e = Object.entries(x ?? {}).map(([k, v]) => [k.trim(), v.trim()] as const).filter(([k, v]) => k && v);
  return e.length ? Object.fromEntries(e) : undefined;
}

/** Brouillon de préparation : valide seulement s'il est récent et bien formé. */
export function readDraft(raw: string | null, now: number, maxAgeMs = 6 * 3_600_000): PrepareState | null {
  if (!raw) return null;
  try { const d = JSON.parse(raw) as { at: number; st: PrepareState }; return d && now - d.at < maxAgeMs && d.st?.pick?.name ? d.st : null; } catch { return null; }
}

export const ratioOf = (dose: number, yieldG: number) => Math.round((yieldG / dose) * 10) / 10;

/** `basket` = [dose, sortie] du panier choisi dans Matériel ; une préférence ne réécrit jamais l'historique. */
export function initialPrepare(pick: Pick, defaultMilk: string, grind = 9, basket?: [number, number]): PrepareState {
  return { pick, iced: pick.iced, milk: defaultMilk, auto: true, syrupOn: !!pick.syrup, pastry: null, dose: basket?.[0] ?? 18, yieldG: basket?.[1] ?? 36, grind, where: 'home', place: '', price: '', pastryPrice: '' };
}

/** Prépare la boisson suivante d'une même visite : même lieu et même visite, le reste repart de zéro. */
export function nextInVisit(s: PrepareState, visitId: string): PrepareState {
  return { ...s, visitId, price: '', pastry: null, pastryPrice: '' };
}

/** Boissons de « Servir vite » : une touche, les réglages du matériel, rien à choisir. */
export const QUICK_DRINKS: Pick[] = [
  { name: 'Espresso', reason: '', iced: false, color: 'esp', cat: 'espresso' },
  { name: 'Cortado', reason: '', iced: false, color: 'lat', cat: 'latte' },
  { name: 'Cappuccino', reason: '', iced: false, color: 'lat', cat: 'latte' },
  { name: 'Flat white', reason: '', iced: false, color: 'lat', cat: 'latte' },
  { name: 'Latte', reason: '', iced: false, color: 'lat', cat: 'latte' }
];

/** Entrée « servie vite » : dose et sortie du panier choisi, mouture du matériel, sans sirop. L'invité décompte le stock mais pas mes habitudes. */
export function quickEntry(pick: Pick, bean: Bean | undefined, defaultMilk: string, grind: number, basket: [number, number] | undefined, guest: boolean, at: number): Entry {
  const e = buildEntry(initialPrepare({ ...pick, syrup: undefined }, defaultMilk, grind, basket), bean, undefined, at);
  return guest ? { ...e, guest: true } : e;
}

/** Entrée d'une recette à versements (V60 Hoffmann, 4:6…) : dose de la recette, décomptée du sachet. Le mode compagnon n'est jamais obligatoire. */
export function pourEntry(name: string, coffeeG: number, bean: Bean | undefined, at: number): Entry {
  return { at, drink: name, cat: 'filtre', where: 'home', beanId: bean?.id, doseG: coffeeG };
}

/** Choisit le sachet de café ouvert le plus pertinent (le plus entamé mais non vide). */
export function defaultBean(beans: Bean[], needG = 18): Bean | undefined {
  const live = beans.filter((b) => b.family === 'cafe' && !b.archived && b.remainingG > 0);
  return live.filter((b) => b.remainingG >= needG).sort((a, b) => a.remainingG - b.remainingG)[0] ?? live.sort((a, b) => b.remainingG - a.remainingG)[0];
}

export function findSyrup(syrups: Syrup[], name?: string): Syrup | undefined {
  if (!name) return undefined;
  const n = name.toLowerCase();
  return syrups.find((s) => s.name.toLowerCase().includes(n) || n.includes(s.name.toLowerCase()));
}

/** Construit l'entrée de carnet à enregistrer (le stock se met à jour dans saveEntry). */
export function buildEntry(s: PrepareState, bean: Bean | undefined, syrup: Syrup | undefined, at: number): Entry {
  const cat: Cat = s.pick.cat;
  const syrupOn = s.syrupOn && s.where === 'home' && !!syrup;
  const hasMilk = cat === 'latte' && s.milk !== 'Sans lait';
  return {
    at, drink: s.pick.name, cat, iced: s.iced, where: s.where,
    place: s.where === 'out' ? s.place.trim() || undefined : undefined,
    price: parsePrice(s.price),
    // Thé, chai… : jamais rattachés à un sachet de café. Un filtre n'a ni sortie ni mouture d'espresso.
    beanId: s.where === 'home' && cat !== 'autre' ? bean?.id : undefined, doseG: cat === 'autre' || s.where === 'out' ? undefined : s.dose,
    yieldG: cat === 'autre' || cat === 'filtre' || s.where === 'out' ? undefined : s.yieldG, grind: cat === 'filtre' || cat === 'autre' ? undefined : s.grind,
    milkType: hasMilk ? s.milk : undefined, milkAuto: hasMilk && !s.iced ? s.auto : undefined,
    syrupId: syrupOn ? syrup!.id : undefined, syrupMl: syrupOn ? syrup!.doseMl : undefined,
    pastry: s.pastry ?? undefined,
    pastryPrice: s.pastry ? parsePrice(s.pastryPrice) : undefined,
    visitId: s.where === 'out' ? s.visitId : undefined,
    extra: cleanExtra(s.extra),
    art: hasMilk && s.art ? s.art : undefined
  };
}
