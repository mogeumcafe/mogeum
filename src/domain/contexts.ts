import type { Cat } from './types';

export type Fx = 'sun' | 'rain' | 'snow' | 'petal' | 'stars' | 'bats' | 'none';
export type Costume =
  | 'gat' | 'umbrella' | 'strawhat' | 'glasses' | 'santa' | 'scarfR' | 'witch' | 'pumpkin' | 'bunny' | 'egg'
  | 'crescent' | 'lantern' | 'beanie' | 'scarfB' | 'flowers' | 'hearts' | 'sign' | 'cap' | 'party' | 'cake'
  | 'beret' | 'hachimaki' | 'sombrero' | 'headphones' | 'toque' | 'roundglasses' | 'mustache' | 'bowtie' | 'flagscarf' | 'cup' | 'croissant' | 'jebena' | 'eiffel' | 'bobby' | 'sailor' | 'mariniere' | 'newsboy';
export type PickColor = 'lat' | 'esp' | 'fil' | 'ice' | 'lil';

export interface Pick { name: string; reason: string; iced: boolean; color: PickColor; cat: Cat; syrup?: string }
export interface CtxInfo { temp?: number; daysUntil?: number; label?: string }
export interface Ctx {
  key: string; label: string; tag: (i: CtxInfo) => string; greet?: string; bubble: string;
  light: [string, string]; dark: [string, string]; costume: Costume[]; fx: Fx; picks: Pick[];
}

const P = (name: string, reason: string, iced: boolean, color: PickColor, cat: Cat, syrup?: string): Pick => ({ name, reason, iced, color, cat, syrup });

export const CONTEXTS: Record<string, Ctx> = {
  ete: { key: 'ete', label: 'Été', tag: (i) => `${i.temp ?? 28} °C · Vacances`, greet: 'Bon après-midi', bubble: 'Vacances ! Un glacé, c’est parfait.', light: ['#BFE0FF', '#D3F3E7'], dark: ['#173246', '#143A36'], costume: ['strawhat', 'glasses'], fx: 'sun',
    picks: [P('Latte glacé vanille', 'Tu préfères le glacé quand il fait chaud', true, 'ice', 'latte', 'vanille'), P('Espresso tonic', 'Vif et frais, sans lait', true, 'esp', 'espresso'), P('Cold brew', 'Infusion à froid, 12 h', true, 'ice', 'filtre')] },
  canicule: { key: 'canicule', label: 'Canicule', tag: (i) => `${i.temp ?? 32} °C · Canicule`, bubble: 'Il fait chaud : reste au frais.', light: ['#FFE6A8', '#FFD0B8'], dark: ['#3A3018', '#3A2420'], costume: ['strawhat', 'glasses'], fx: 'sun',
    picks: [P('Latte glacé', 'Frais et doux', true, 'ice', 'latte'), P('Cold brew', 'Infusion à froid, 12 h', true, 'ice', 'filtre'), P('Thé glacé', 'Pour rester léger', true, 'lil', 'autre')] },
  pluie: { key: 'pluie', label: 'Pluie', tag: (i) => `${i.temp ?? 9} °C · Pluie`, greet: 'Bonne journée', bubble: 'Il pleut, mais j’ai mon parapluie.', light: ['#CBD9F2', '#E3E9F8'], dark: ['#1C2633', '#1A2D36'], costume: ['gat', 'umbrella'], fx: 'rain',
    picks: [P('Latte noisette', 'Chaud et doux sous la pluie', false, 'lat', 'latte', 'noisette'), P('Earl grey', 'Un thé pour la pluie', false, 'lil', 'autre'), P('Cortado', 'Court et intense', false, 'esp', 'espresso')] },
  neige: { key: 'neige', label: 'Neige', tag: (i) => `${i.temp ?? -1} °C · Neige`, bubble: 'De la neige ! Un mocha, vite.', light: ['#E8F1FF', '#DCE6F7'], dark: ['#1E2230', '#232838'], costume: ['beanie', 'scarfB'], fx: 'snow',
    picks: [P('Mocha chaud', 'Chocolat et espresso', false, 'esp', 'espresso'), P('Chai latte', 'Épices chaudes', false, 'lil', 'autre', 'chai'), P('Latte pain d’épices', 'Pour les jours de neige', false, 'lat', 'latte', 'pain d’épices')] },
  hiver: { key: 'hiver', label: 'Hiver', tag: (i) => `${i.temp ?? 4} °C · Hiver`, greet: 'Bon matin', bubble: 'Brrr… un café chaud, vite.', light: ['#D2DEFF', '#E6D8FF'], dark: ['#1E2540', '#2A2440'], costume: ['beanie', 'scarfB'], fx: 'snow',
    picks: [P('Latte cannelle', 'Il fait froid dehors', false, 'lat', 'latte', 'cannelle'), P('Chai latte', 'Épices chaudes', false, 'lil', 'autre', 'chai'), P('Flat white', 'Double shot, micromousse', false, 'lat', 'latte')] },
  printemps: { key: 'printemps', label: 'Printemps', tag: (i) => `${i.temp ?? 16} °C · Printemps`, greet: 'Bon matin', bubble: 'Les fleurs reviennent, moi aussi.', light: ['#FFE9F1', '#E4F8D6'], dark: ['#3A2530', '#1F3325'], costume: ['flowers'], fx: 'petal',
    picks: [P('Latte sakura', 'Sirop de fleur de cerisier', false, 'lat', 'latte', 'sakura'), P('Flat white', 'Léger et net', false, 'lat', 'latte'), P('Matcha latte', 'Vert et doux', false, 'lil', 'autre')] },
  automne: { key: 'automne', label: 'Automne', tag: (i) => `${i.temp ?? 12} °C · Automne`, greet: 'Bon matin', bubble: 'Les feuilles tombent, le café fume.', light: ['#FFE0C2', '#F6D2D8'], dark: ['#3A2A1C', '#33232A'], costume: ['gat', 'scarfR'], fx: 'petal',
    picks: [P('Latte noisette', 'Doux et réconfortant', false, 'lat', 'latte', 'noisette'), P('Latte potiron-épices', 'Le classique de saison', false, 'lat', 'latte', 'potiron épicé'), P('Chai latte', 'Épices chaudes', false, 'lil', 'autre', 'chai')] },
  noel: { key: 'noel', label: 'Noël', tag: (i) => `Noël dans ${i.daysUntil ?? 14} jours`, greet: 'Joyeuses fêtes', bubble: 'Ho ho ho ! Du pain d’épices ?', light: ['#FFD0E0', '#FFE6C2'], dark: ['#3A1F2B', '#3A2F1E'], costume: ['santa', 'scarfR'], fx: 'snow',
    picks: [P('Latte pain d’épices', 'Recette de saison', false, 'esp', 'latte', 'pain d’épices'), P('Cappuccino orange-cannelle', 'Parfum de fêtes', false, 'lat', 'latte'), P('Mocha chaud', 'Chocolat et espresso', false, 'esp', 'espresso')] },
  halloween: { key: 'halloween', label: 'Halloween', tag: () => 'Halloween · 31 oct.', greet: 'Bouh !', bubble: 'Une citrouille dans ta tasse ?', light: ['#E3D4FF', '#FFD9B8'], dark: ['#2A1F3D', '#3A2A18'], costume: ['witch', 'pumpkin'], fx: 'bats',
    picks: [P('Latte potiron-épices', 'Le classique de saison', false, 'lil', 'latte', 'potiron épicé'), P('Mocha cannelle', 'Sombre et réconfortant', false, 'esp', 'espresso'), P('Espresso', 'Pour une nuit blanche', false, 'esp', 'espresso')] },
  paques: { key: 'paques', label: 'Pâques', tag: (i) => (i.daysUntil && i.daysUntil > 0 ? `Pâques dans ${i.daysUntil} jours` : 'Pâques'), greet: 'Joyeuses Pâques', bubble: 'Cherche les œufs, je garde le café.', light: ['#FFE3EE', '#E4F8D6'], dark: ['#3A2530', '#1F3325'], costume: ['bunny', 'egg'], fx: 'petal',
    picks: [P('Latte praliné', 'Douceur de saison', false, 'lat', 'latte', 'praliné'), P('Mocha chocolat blanc', 'Gourmand', false, 'esp', 'espresso'), P('Cappuccino', 'Mousse épaisse', false, 'lat', 'latte')] },
  aid: { key: 'aid', label: 'Aïd', tag: (i) => (i.daysUntil ? `Aïd · dans ${i.daysUntil} jours` : 'Aïd'), greet: 'Aïd Moubarak', bubble: 'Une lanterne et un café parfumé.', light: ['#D9E8FF', '#FFE9B8'], dark: ['#1A2540', '#3A3320'], costume: ['gat', 'crescent', 'lantern'], fx: 'stars',
    picks: [P('Latte cardamome-dattes', 'Parfumé et doux', false, 'lat', 'latte', 'cardamome'), P('Café à la cardamome', 'À la cafetière moka', false, 'esp', 'filtre'), P('Thé à la menthe', 'Frais et doux', false, 'lil', 'autre')] },
  ramadan: { key: 'ramadan', label: 'Ramadan', tag: (i) => i.label ?? 'Ramadan', greet: 'Ramadan Moubarak', bubble: 'Après le ftour : un café doux ou un thé.', light: ['#D9E8FF', '#FFE9B8'], dark: ['#1A2540', '#3A3320'], costume: ['gat', 'crescent', 'lantern'], fx: 'stars',
    picks: [P('Latte dattes-cardamome', 'Doux, pour le ftour', false, 'lat', 'latte', 'dattes'), P('Thé à la menthe', 'Léger, après le repas', false, 'lil', 'autre'), P('Café à la cardamome', 'À la cafetière moka', false, 'esp', 'filtre')] },
  valentin: { key: 'valentin', label: 'Saint-Valentin', tag: () => 'Saint-Valentin · 14 fév.', greet: 'Joyeuse Saint-Valentin', bubble: 'Un petit mocha à partager ?', light: ['#FFD0DC', '#FFE2EA'], dark: ['#3A1F2B', '#2E2230'], costume: ['gat', 'hearts'], fx: 'petal',
    picks: [P('Mocha framboise', 'Chocolat et fruits rouges', false, 'esp', 'espresso', 'framboise'), P('Latte rose', 'Doux et floral', false, 'lat', 'latte', 'rose'), P('Chai latte', 'À deux, bien chaud', false, 'lil', 'autre', 'chai')] },
  black: { key: 'black', label: 'Black Friday', tag: () => 'Black Friday', greet: 'Bon plan ?', bubble: 'Black Friday : vérifie ton stock avant de craquer.', light: ['#FFE0A8', '#FFD0B8'], dark: ['#3A2F18', '#3A2420'], costume: ['sign', 'glasses'], fx: 'none',
    picks: [P('Latte vanille', 'Ton classique', false, 'lat', 'latte', 'vanille'), P('Espresso', 'Une dose, un shot', false, 'esp', 'espresso'), P('Filtre V60', 'Ton stock de filtre', false, 'fil', 'filtre')] },
  scolaires: { key: 'scolaires', label: 'Vacances scolaires', tag: () => 'Vacances scolaires', greet: 'Grasse mat ?', bubble: 'Pas d’école : un brunch, un café à rallonge.', light: ['#CFE6FF', '#FFE9B8'], dark: ['#173246', '#3A3320'], costume: ['gat', 'cap'], fx: 'none',
    picks: [P('Cappuccino', 'Pour le brunch', false, 'lat', 'latte'), P('Chai latte', 'Épicé et doux', false, 'lil', 'autre', 'chai'), P('Latte glacé vanille', 'Si le soleil est là', true, 'ice', 'latte', 'vanille')] },
  anniv: { key: 'anniv', label: 'Anniversaire', tag: () => 'Anniversaire', greet: 'Joyeux anniversaire', bubble: 'C’est jour de gâteau !', light: ['#FFD0E0', '#FFF1C2'], dark: ['#3A1F2B', '#3A3320'], costume: ['party', 'cake'], fx: 'petal',
    picks: [P('Latte vanille', 'Doux, comme un gâteau', false, 'lat', 'latte', 'vanille'), P('Bubble tea', 'Pour trinquer autrement', true, 'lil', 'autre'), P('Cheesecake', 'Avec un espresso', false, 'esp', 'espresso')] }
};

export const ALL_CONTEXT_KEYS = Object.keys(CONTEXTS);
