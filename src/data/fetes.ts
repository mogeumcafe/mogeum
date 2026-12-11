import type { Costume, Fx } from '../domain/contexts';
import type { CustomFete } from '../domain/types';

export const COSTUMES: { id: Costume; name: string }[] = [
  { id: 'gat', name: 'Gat' }, { id: 'party', name: 'Chapeau de fête' }, { id: 'cake', name: 'Gâteau' }, { id: 'santa', name: 'Bonnet rouge' },
  { id: 'hearts', name: 'Cœurs' }, { id: 'flowers', name: 'Fleurs' }, { id: 'crescent', name: 'Croissant' }, { id: 'lantern', name: 'Lanterne' },
  { id: 'beanie', name: 'Bonnet' }, { id: 'strawhat', name: 'Chapeau de paille' }, { id: 'sign', name: 'Panneau' }, { id: 'cap', name: 'Casquette' }
];
export const FXS: { id: Fx; name: string }[] = [{ id: 'none', name: 'Aucun' }, { id: 'sun', name: 'Soleil' }, { id: 'petal', name: 'Pétales' }, { id: 'stars', name: 'Étoiles' }, { id: 'snow', name: 'Neige' }];
export const BGS: { name: string; light: [string, string]; dark: [string, string] }[] = [
  { name: 'Pêche', light: ['#FFE0C2', '#FFD0E0'], dark: ['#3A2A1C', '#3A1F2B'] },
  { name: 'Lilas', light: ['#E3D4FF', '#D9E8FF'], dark: ['#2A1F3D', '#1E2540'] },
  { name: 'Menthe', light: ['#D3F3E7', '#E4F8D6'], dark: ['#143A36', '#1F3A28'] },
  { name: 'Ciel', light: ['#BFE0FF', '#E6D8FF'], dark: ['#173246', '#2A2440'] },
  { name: 'Or', light: ['#FFE6A8', '#FFD0B8'], dark: ['#3A3018', '#3A2420'] }
];
export interface DrinkChoice { name: string; cat: 'latte' | 'espresso' | 'filtre' | 'autre'; color: 'lat' | 'esp' | 'fil' | 'ice' | 'lil'; iced: boolean }
export const DRINKS: DrinkChoice[] = [
  { name: 'Latte', cat: 'latte', color: 'lat', iced: false }, { name: 'Cappuccino', cat: 'latte', color: 'lat', iced: false }, { name: 'Flat white', cat: 'latte', color: 'lat', iced: false },
  { name: 'Espresso', cat: 'espresso', color: 'esp', iced: false }, { name: 'Mocha chaud', cat: 'espresso', color: 'esp', iced: false }, { name: 'Café filtre', cat: 'filtre', color: 'fil', iced: false },
  { name: 'Latte glacé', cat: 'latte', color: 'ice', iced: true }, { name: 'Cold brew', cat: 'filtre', color: 'ice', iced: true },
  { name: 'Chai latte', cat: 'autre', color: 'lil', iced: false }, { name: 'Thé', cat: 'autre', color: 'lil', iced: false }, { name: 'Matcha latte', cat: 'autre', color: 'lil', iced: false }, { name: 'Bubble tea', cat: 'autre', color: 'lil', iced: true }
];

type Cat = Omit<CustomFete, 'id' | 'enabled'>;
const C = (name: string, c: Partial<Cat> & Pick<Cat, 'kind' | 'month' | 'day'>): Cat => ({ name, lead: 3, costume: 'party', fx: 'stars', bg: 0, picks: ['Latte', 'Chai latte', 'Espresso'], ...c });
/** Catalogue prêt à activer (dates fixes ou calculées ; Diwali, Hanoukka : à régler chaque année). */
export const FETE_CATALOG: Cat[] = [
  C('Nouvel An', { kind: 'fixed', month: 0, day: 1, lead: 2, bg: 3 }),
  C('Fête des mères', { kind: 'weekday', month: 4, day: 1, weekday: 6, nth: 5, costume: 'flowers', fx: 'petal', bg: 0, lead: 4 }),
  C('Fête des pères', { kind: 'weekday', month: 5, day: 1, weekday: 6, nth: 3, costume: 'party', fx: 'none', bg: 3, lead: 4 }),
  C('Fête de la musique', { kind: 'fixed', month: 5, day: 21, costume: 'party', fx: 'stars', bg: 1, lead: 1 }),
  C('Thanksgiving', { kind: 'weekday', month: 10, day: 1, weekday: 3, nth: 4, costume: 'cap', fx: 'none', bg: 4, lead: 3 }),
  C('Nowruz', { kind: 'fixed', month: 2, day: 20, costume: 'flowers', fx: 'petal', bg: 2, lead: 3 }),
  C('Diwali (date à régler)', { kind: 'range', month: 10, day: 1, endMonth: 10, endDay: 5, costume: 'lantern', fx: 'stars', bg: 4, lead: 2 }),
  C('Hanoukka (date à régler)', { kind: 'range', month: 11, day: 8, endMonth: 11, endDay: 15, costume: 'lantern', fx: 'stars', bg: 3, lead: 1 })
];
