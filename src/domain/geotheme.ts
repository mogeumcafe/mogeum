import type { Costume } from './contexts';

/** Thèmes de lieu pour Lemur-nim : une zone se devine UNE fois à partir d'une position arrondie ; seul l'identifiant de zone est gardé. */
export interface ThemeZone { id: string; name: string; lat: number; lng: number; radiusKm: number; head?: Costume; face?: Costume; neck?: Costume; hand?: Costume; flagId?: string; /** Couleurs de l'écharpe (thème perso). */ flag?: [string, string, string]; line: string; custom?: boolean; /** Thème coupé (interrupteur de la liste) : jamais appliqué tout seul. */ off?: boolean; /** Conditions facultatives : toutes doivent être remplies. */ cond?: ThemeCond }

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
    lat: geo ? Math.round(t.lat * 200) / 200 : 0, lng: geo ? Math.round(t.lng * 200) / 200 : 0, radiusKm: geo ? Math.min(500, t.radiusKm) : 0, cond: cleanCond(t.cond),
    flag: t.flag && t.flag.every(hex) ? t.flag : undefined };
}

// ---- Conditions et application automatique ----
export type CondWeather = 'rain' | 'snow' | 'hot' | 'cold';
export type CondSeason = 'printemps' | 'ete' | 'automne' | 'hiver';
export type CondPart = 'matin' | 'apres-midi' | 'soir' | 'nuit';
/** Toutes les conditions renseignées doivent être vraies. `from` et `to` : « MM-JJ », période qui peut enjamber le nouvel an. */
export interface ThemeCond { weather?: CondWeather; season?: CondSeason; part?: CondPart; from?: string; to?: string }
export interface WeatherLike { tempC: number; rain: boolean; snow: boolean }
export const HOT_C = 28, COLD_C = 5;
const MMDD = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

export function seasonOf(d: Date): CondSeason { const m = d.getMonth(); return m >= 2 && m <= 4 ? 'printemps' : m >= 5 && m <= 7 ? 'ete' : m >= 8 && m <= 10 ? 'automne' : 'hiver'; }
export function partOf(d: Date): CondPart { const h = d.getHours(); return h >= 5 && h < 12 ? 'matin' : h >= 12 && h < 18 ? 'apres-midi' : h >= 18 && h < 23 ? 'soir' : 'nuit'; }
const mmdd = (d: Date) => `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const hasCond = (c?: ThemeCond) => !!c && !!(c.weather || c.season || c.part || (c.from && c.to));

/** Les conditions sont-elles remplies ? Météo inconnue : une condition météo n'est jamais remplie (on n'invente rien). */
export function conditionsMet(c: ThemeCond | undefined, now: Date, weather?: WeatherLike | null): boolean {
  if (!c) return true;
  if (c.weather) {
    if (!weather) return false;
    const ok = c.weather === 'rain' ? weather.rain : c.weather === 'snow' ? weather.snow : c.weather === 'hot' ? weather.tempC >= HOT_C : weather.tempC <= COLD_C;
    if (!ok) return false;
  }
  if (c.season && seasonOf(now) !== c.season) return false;
  if (c.part && partOf(now) !== c.part) return false;
  if (c.from && c.to && MMDD.test(c.from) && MMDD.test(c.to)) {
    const t = mmdd(now);
    const inside = c.from <= c.to ? t >= c.from && t <= c.to : t >= c.from || t <= c.to;
    if (!inside) return false;
  }
  return true;
}

/**
 * Thème perso à appliquer maintenant : zone (position déjà connue, arrondie) ET conditions. Un thème sans zone mais avec
 * conditions ne dépend que d'elles ; un thème sans zone ni condition reste manuel. En cas de plusieurs : la zone la plus petite,
 * puis les thèmes avec le plus de conditions. Aucune lecture de position ici : on reçoit celle déjà mémorisée.
 */
export function autoTheme(pos: { lat: number; lon: number } | undefined, themes: ThemeZone[], now: Date, weather?: WeatherLike | null): ThemeZone | null {
  const ok = themes.filter((t) => {
    if (t.off) return false;
    const geo = t.radiusKm > 0; if (!geo && !hasCond(t.cond)) return false;
    if (geo && (!pos || distanceKm(pos.lat, pos.lon, t.lat, t.lng) > t.radiusKm)) return false;
    return conditionsMet(t.cond, now, weather);
  });
  const nb = (t: ThemeZone) => t.cond ? Object.values(t.cond).filter(Boolean).length : 0;
  ok.sort((a, b) => (a.radiusKm || 1e9) - (b.radiusKm || 1e9) || nb(b) - nb(a));
  return ok[0] ?? null;
}

function cleanCond(c?: ThemeCond): ThemeCond | undefined {
  if (!c) return undefined;
  const o: ThemeCond = {};
  if (c.weather && ['rain', 'snow', 'hot', 'cold'].includes(c.weather)) o.weather = c.weather;
  if (c.season && ['printemps', 'ete', 'automne', 'hiver'].includes(c.season)) o.season = c.season;
  if (c.part && ['matin', 'apres-midi', 'soir', 'nuit'].includes(c.part)) o.part = c.part;
  if (c.from && c.to && MMDD.test(c.from) && MMDD.test(c.to)) { o.from = c.from; o.to = c.to; }
  return hasCond(o) ? o : undefined;
}

// ---- Catalogue de zones : pays, régions et lieux connus ----
export interface ZonePreset { id: string; name: string; lat: number; lng: number; radiusKm: number; group: 'region' | 'lieu'; flagId?: string; head?: Costume; hand?: Costume }
export const ZONE_PRESETS: ZonePreset[] = [
  { id: 'espagne', name: 'Espagne', lat: 40.4, lng: -3.7, radiusKm: 450, group: 'region', head: 'sombrero', hand: 'cup' },
  { id: 'bretagne', name: 'Bretagne', lat: 48.2, lng: -2.9, radiusKm: 140, group: 'region', head: 'sailor', hand: 'cup' },
  { id: 'provence', name: 'Provence', lat: 43.8, lng: 5.8, radiusKm: 110, group: 'region', head: 'sombrero', hand: 'cup' },
  { id: 'italie', name: 'Italie', lat: 42.5, lng: 12.5, radiusKm: 450, group: 'region', flagId: 'it', head: 'toque', hand: 'cup' },
  { id: 'japon', name: 'Japon', lat: 36.2, lng: 138.2, radiusKm: 480, group: 'region', flagId: 'jp', head: 'hachimaki', hand: 'cup' },
  { id: 'royaume-uni', name: 'Royaume-Uni', lat: 54.0, lng: -2.5, radiusKm: 430, group: 'region', flagId: 'uk', head: 'bobby', hand: 'cup' },
  { id: 'coree', name: 'Corée du Sud', lat: 36.5, lng: 127.8, radiusKm: 250, group: 'region', flagId: 'kr', head: 'gat', hand: 'cup' },
  { id: 'france', name: 'France', lat: 46.6, lng: 2.4, radiusKm: 500, group: 'region', flagId: 'fr', head: 'beret', hand: 'croissant' },
  { id: 'eiffel', name: 'Tour Eiffel', lat: 48.8584, lng: 2.2945, radiusKm: 1, group: 'lieu', flagId: 'fr', head: 'beret', hand: 'eiffel' },
  { id: 'bigben', name: 'Big Ben', lat: 51.5007, lng: -0.1246, radiusKm: 1, group: 'lieu', flagId: 'uk', head: 'bobby', hand: 'cup' },
  { id: 'sagrada', name: 'Sagrada Família', lat: 41.4036, lng: 2.1744, radiusKm: 1, group: 'lieu', head: 'sombrero', hand: 'cup' },
  { id: 'colisee', name: 'Colisée', lat: 41.8902, lng: 12.4922, radiusKm: 1, group: 'lieu', flagId: 'it', head: 'toque', hand: 'cup' },
  { id: 'msm', name: 'Mont-Saint-Michel', lat: 48.636, lng: -1.5115, radiusKm: 5, group: 'lieu', head: 'sailor', hand: 'cup' }
];
export const THEME_RADII = [1, 5, 25, 100] as const;
