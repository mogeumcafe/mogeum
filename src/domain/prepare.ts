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
}

export const ratioOf = (dose: number, yieldG: number) => Math.round((yieldG / dose) * 10) / 10;

export function initialPrepare(pick: Pick, defaultMilk: string): PrepareState {
  return { pick, iced: pick.iced, milk: defaultMilk, auto: true, syrupOn: !!pick.syrup, pastry: null, dose: 18, yieldG: 36, grind: 14 };
}

/** Choisit le sachet de café ouvert le plus pertinent (le plus entamé mais non vide). */
export function defaultBean(beans: Bean[]): Bean | undefined {
  return beans.filter((b) => b.family === 'cafe' && b.remainingG >= 18).sort((a, b) => a.remainingG - b.remainingG)[0] ?? beans.find((b) => b.family === 'cafe');
}

export function findSyrup(syrups: Syrup[], name?: string): Syrup | undefined {
  if (!name) return undefined;
  const n = name.toLowerCase();
  return syrups.find((s) => s.name.toLowerCase().includes(n) || n.includes(s.name.toLowerCase()));
}

/** Construit l'entrée de carnet à enregistrer (le stock se met à jour dans saveEntry). */
export function buildEntry(s: PrepareState, bean: Bean | undefined, syrup: Syrup | undefined, at: number): Entry {
  const cat: Cat = s.pick.cat;
  const hasMilk = cat === 'latte' && s.milk !== 'Sans lait';
  return {
    at, drink: s.pick.name, cat, iced: s.iced, where: 'home',
    beanId: bean?.id, doseG: cat === 'autre' ? undefined : s.dose, yieldG: cat === 'autre' ? undefined : s.yieldG, grind: s.grind,
    milkType: hasMilk ? s.milk : undefined, milkAuto: hasMilk && !s.iced ? s.auto : undefined,
    syrupId: s.syrupOn && syrup ? syrup.id : undefined, syrupMl: s.syrupOn && syrup ? syrup.doseMl : undefined,
    pastry: s.pastry ?? undefined
  };
}
