import type { Costume } from './contexts';
import { zoneById, type ThemeZone } from './geotheme';

/** Garde-robe perso de Lemur-nim : un objet par emplacement + un thème de pays optionnel. */
export type Slot = 'head' | 'face' | 'neck' | 'hand';
export interface Item { id: Costume; name: string; slot: Slot }
export interface Country { id: string; name: string; flag: [string, string, string]; head?: Costume; hand?: Costume; line: string }
/** Accessoire importé en SVG (déjà nettoyé) : un emplacement parmi tête, cou ou main. */
export interface CustomAccessory { markup: string; viewBox: string; slot: 'head' | 'neck' | 'hand' }
export interface Look { head?: Costume; face?: Costume; neck?: Costume; hand?: Costume; country?: string; /** Zone de lieu (voir geotheme.ts) : thème par position ou choisi à la main. */ geo?: string }

export const ITEMS: Item[] = [
  { id: 'gat', name: 'Gat coréen', slot: 'head' }, { id: 'bobby', name: 'Casque de bobby', slot: 'head' }, { id: 'sailor', name: 'Bonnet de marin', slot: 'head' }, { id: 'newsboy', name: 'Casquette gavroche', slot: 'head' }, { id: 'beret', name: 'Béret', slot: 'head' }, { id: 'hachimaki', name: 'Bandeau', slot: 'head' },
  { id: 'sombrero', name: 'Chapeau de paille large', slot: 'head' }, { id: 'headphones', name: 'Casque', slot: 'head' }, { id: 'toque', name: 'Toque', slot: 'head' },
  { id: 'glasses', name: 'Lunettes noires', slot: 'face' }, { id: 'roundglasses', name: 'Lunettes rondes', slot: 'face' }, { id: 'mustache', name: 'Moustache', slot: 'face' },
  { id: 'bowtie', name: 'Nœud papillon', slot: 'neck' }, { id: 'mariniere', name: 'Marinière', slot: 'neck' }, { id: 'scarfR', name: 'Écharpe rouge', slot: 'neck' }, { id: 'flagscarf', name: 'Écharpe aux couleurs du pays', slot: 'neck' },
  { id: 'cup', name: 'Tasse de café', slot: 'hand' }, { id: 'eiffel', name: 'Tour Eiffel', slot: 'hand' }, { id: 'croissant', name: 'Croissant', slot: 'hand' }, { id: 'jebena', name: 'Cafetière jebena', slot: 'hand' }, { id: 'cake', name: 'Gâteau', slot: 'hand' }
];

export const COUNTRIES: Country[] = [
  { id: 'kr', name: 'Corée', flag: ['#FFFFFF', '#E8456B', '#3D9BFF'], head: 'gat', hand: 'cup', line: 'Annyeong ! Un café avec ça ?' },
  { id: 'fr', name: 'France', flag: ['#3D6BFF', '#FFFFFF', '#E8456B'], head: 'beret', hand: 'croissant', line: 'Un petit crème et un croissant !' },
  { id: 'jp', name: 'Japon', flag: ['#FFFFFF', '#E8456B', '#FFFFFF'], head: 'hachimaki', hand: 'cup', line: 'Kissaten du jour : filtre lent.' },
  { id: 'it', name: 'Italie', flag: ['#2F9E5B', '#FFFFFF', '#E8456B'], head: 'toque', hand: 'cup', line: 'Un espresso, au comptoir.' },
  { id: 'et', name: 'Éthiopie', flag: ['#2F9E5B', '#FFC857', '#E8456B'], head: undefined, hand: 'jebena', line: 'Ici, le café est né : on prend le temps.' },
  { id: 'uk', name: 'Royaume-Uni', flag: ['#3D6BFF', '#FFFFFF', '#E8456B'], head: 'bobby', hand: 'cup', line: 'Un café, et au rapport !' },
  { id: 'co', name: 'Colombie', flag: ['#FFC857', '#3D6BFF', '#E8456B'], head: 'sombrero', hand: 'cup', line: 'Un tinto pour commencer ?' }
];

export const country = (id?: string) => COUNTRIES.find((c) => c.id === id);

/** Costumes propres aux fêtes : eux seuls prennent le pas sur un thème perso. La météo et la saison (parapluie, bonnet, fleurs…) passent après. */
export const FESTIVE_COSTUMES: Costume[] = ['santa', 'witch', 'pumpkin', 'bunny', 'egg', 'crescent', 'lantern', 'hearts', 'sign', 'party', 'cake', 'cap'];

/**
 * Costumes à afficher. Priorité : fête > thème perso (choisi à la main, ou automatique si `auto`) > météo > saison.
 * Sans thème ni choix perso, la météo ou la saison habille Lemur-nim comme avant.
 */
export function resolveLook(contextCostume: Costume[], look: Look, custom: ThemeZone[] = [], auto?: ThemeZone | null, festiveKey?: boolean): { costume: Costume[]; flag?: [string, string, string] } {
  const festive = festiveKey ?? contextCostume.some((c) => FESTIVE_COSTUMES.includes(c));
  const z = zoneById(look.geo, custom) ?? auto ?? undefined;
  const c = country(look.country) ?? country(z?.flagId);
  const themed = !!(z || c || look.head);
  const head = look.head ?? z?.head ?? c?.head ?? 'gat';
  const hand = look.hand ?? z?.hand ?? c?.hand;
  const neck = look.neck ?? z?.neck ?? (c ? 'flagscarf' : undefined);
  const mine = [look.face ?? z?.face, neck, hand].filter(Boolean) as Costume[];
  const plain = !festive && !themed && contextCostume.some((x) => x !== 'gat'); // météo ou saison seules
  const base = festive || plain ? contextCostume : [head];
  const extra = festive ? mine.filter((x) => !['cake'].includes(x) || !contextCostume.includes('cake')) : [...mine];
  const out = [...base, ...extra.filter((x) => !base.includes(x))];
  return { costume: out, flag: out.includes('flagscarf') ? z?.flag ?? c?.flag ?? ['#E8456B', '#FFFFFF', '#3D9BFF'] : undefined };
}
