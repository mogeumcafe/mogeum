import type { Costume } from './contexts';

/** Thèmes de lieu pour Lemur-nim : une zone se devine UNE fois à partir d'une position arrondie ; seul l'identifiant de zone est gardé. */
export interface ThemeZone { id: string; name: string; lat: number; lng: number; radiusKm: number; head?: Costume; face?: Costume; neck?: Costume; hand?: Costume; flagId?: string; /** Couleurs de l'écharpe (thème perso). */ flag?: [string, string, string]; line: string; custom?: boolean }

export const ZONES: ThemeZone[] = [
  { id: 'paris', name: 'Paris', lat: 48.8566, lng: 2.3522, radiusKm: 25, head: 'beret', hand: 'eiffel', neck: 'flagscarf', flagId: 'fr', line: 'La tour Eiffel est en vue : béret de rigueur !' },
  { id: 'bretagne', name: 'Bretagne', lat: 48.2, lng: -2.9, radiusKm: 140, head: 'sailor', neck: 'mariniere', hand: 'cup', line: 'Marinière, bonnet de marin et un café face au vent.' },
  { id: 'londres', name: 'Londres', lat: 51.5072, lng: -0.1276, radiusKm: 35, head: 'bobby', hand: 'cup', flagId: 'uk', line: 'Un thé ? Non, un café, et au rapport !' },
  { id: 'seoul', name: 'Séoul', lat: 37.5665, lng: 126.978, radiusKm: 40, head: 'gat', hand: 'cup', flagId: 'kr', line: 'Annyeong ! On prend un café à emporter ?' },
  { id: 'tokyo', name: 'Tokyo', lat: 35.6762, lng: 139.6503, radiusKm: 50, head: 'hachimaki', hand: 'cup', flagId: 'jp', line: 'Kissaten du jour : filtre lent.' },
  { id: 'newyork', name: 'New York', lat: 40.7128, lng: -74.006, radiusKm: 45, head: 'newsboy', hand: 'cup', line: 'Un café pour la route, comme à New York.' }
];

const R = 6371;
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat), dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** La zone qui contient la position ; en cas de chevauchement, la plus petite (la plus précise). Les thèmes perso (`custom`) sont ajoutés aux intégrés. */
export function zoneFor(lat: number, lng: number, custom: ThemeZone[] = []): ThemeZone | null {
  const inside = [...ZONES, ...custom].filter((z) => z.radiusKm > 0 && distanceKm(lat, lng, z.lat, z.lng) <= z.radiusKm).sort((a, b) => a.radiusKm - b.radiusKm);
  return inside[0] ?? null;
}
export const zoneById = (id?: string, custom: ThemeZone[] = []) => [...ZONES, ...custom].find((z) => z.id === id);

/** Un thème perso valide : nom, phrase courte ; la position (facultative) doit être cohérente. */
export function cleanTheme(t: ThemeZone): ThemeZone | null {
  const name = t.name.trim().slice(0, 30), line = t.line.trim().slice(0, 90);
  if (!name) return null;
  const geo = Number.isFinite(t.lat) && Number.isFinite(t.lng) && Math.abs(t.lat) <= 90 && Math.abs(t.lng) <= 180 && t.radiusKm > 0;
  const hex = (c: string) => /^#[0-9a-fA-F]{6}$/.test(c);
  return { ...t, id: t.id.startsWith('my-') ? t.id : 'my-' + t.id, name, line: line || `${name} !`, custom: true,
    lat: geo ? Math.round(t.lat * 100) / 100 : 0, lng: geo ? Math.round(t.lng * 100) / 100 : 0, radiusKm: geo ? Math.min(500, t.radiusKm) : 0,
    flag: t.flag && t.flag.every(hex) ? t.flag : undefined };
}
