import type { Costume } from './contexts';

/** Garde-robe perso de Lemur-nim : un objet par emplacement + un thème de pays optionnel. */
export type Slot = 'head' | 'face' | 'neck' | 'hand';
export interface Item { id: Costume; name: string; slot: Slot }
export interface Country { id: string; name: string; flag: [string, string, string]; head?: Costume; hand?: Costume; line: string }
export interface Look { head?: Costume; face?: Costume; neck?: Costume; hand?: Costume; country?: string }

export const ITEMS: Item[] = [
  { id: 'gat', name: 'Gat coréen', slot: 'head' }, { id: 'beret', name: 'Béret', slot: 'head' }, { id: 'hachimaki', name: 'Bandeau', slot: 'head' },
  { id: 'sombrero', name: 'Chapeau de paille large', slot: 'head' }, { id: 'headphones', name: 'Casque', slot: 'head' }, { id: 'toque', name: 'Toque', slot: 'head' },
  { id: 'glasses', name: 'Lunettes noires', slot: 'face' }, { id: 'roundglasses', name: 'Lunettes rondes', slot: 'face' }, { id: 'mustache', name: 'Moustache', slot: 'face' },
  { id: 'bowtie', name: 'Nœud papillon', slot: 'neck' }, { id: 'scarfR', name: 'Écharpe rouge', slot: 'neck' }, { id: 'flagscarf', name: 'Écharpe aux couleurs du pays', slot: 'neck' },
  { id: 'cup', name: 'Tasse de café', slot: 'hand' }, { id: 'croissant', name: 'Croissant', slot: 'hand' }, { id: 'jebena', name: 'Cafetière jebena', slot: 'hand' }, { id: 'cake', name: 'Gâteau', slot: 'hand' }
];

export const COUNTRIES: Country[] = [
  { id: 'kr', name: 'Corée', flag: ['#FFFFFF', '#E8456B', '#3D9BFF'], head: 'gat', hand: 'cup', line: 'Annyeong ! Un café avec ça ?' },
  { id: 'fr', name: 'France', flag: ['#3D6BFF', '#FFFFFF', '#E8456B'], head: 'beret', hand: 'croissant', line: 'Un petit crème et un croissant !' },
  { id: 'jp', name: 'Japon', flag: ['#FFFFFF', '#E8456B', '#FFFFFF'], head: 'hachimaki', hand: 'cup', line: 'Kissaten du jour : filtre lent.' },
  { id: 'it', name: 'Italie', flag: ['#2F9E5B', '#FFFFFF', '#E8456B'], head: 'toque', hand: 'cup', line: 'Un espresso, au comptoir.' },
  { id: 'et', name: 'Éthiopie', flag: ['#2F9E5B', '#FFC857', '#E8456B'], head: undefined, hand: 'jebena', line: 'Ici, le café est né : on prend le temps.' },
  { id: 'co', name: 'Colombie', flag: ['#FFC857', '#3D6BFF', '#E8456B'], head: 'sombrero', hand: 'cup', line: 'Un tinto pour commencer ?' }
];

export const country = (id?: string) => COUNTRIES.find((c) => c.id === id);

/**
 * Costumes à afficher. Le contexte (fête, météo) garde la priorité sur la tête et l'objet en main ;
 * sans contexte particulier, c'est la garde-robe perso (et le thème de pays pour ce qui n'est pas choisi).
 */
export function resolveLook(contextCostume: Costume[], look: Look): { costume: Costume[]; flag?: [string, string, string] } {
  const festive = contextCostume.some((c) => c !== 'gat');
  const c = country(look.country);
  const head = look.head ?? c?.head ?? 'gat';
  const hand = look.hand ?? c?.hand;
  const neck = look.neck ?? (c ? 'flagscarf' : undefined);
  const mine = [look.face, neck, hand].filter(Boolean) as Costume[];
  const base = festive ? contextCostume : [head];
  const extra = festive ? mine.filter((x) => !['cake'].includes(x) || !contextCostume.includes('cake')) : [...mine];
  const out = [...base, ...extra.filter((x) => !base.includes(x))];
  return { costume: out, flag: out.includes('flagscarf') ? c?.flag ?? ['#E8456B', '#FFFFFF', '#3D9BFF'] : undefined };
}
