import type { Weather } from '../domain/context';

const KEY = 'mogeum-weather';
/** Au-delà, on recharge : la météo reste d'actualité 25 minutes (l'intervalle de rechargement est de 30 min). */
const MAX_AGE = 25 * 60_000;

interface Cached { at: number; lat: number; lon: number; w: Weather }

/** Arrondi à ~500 m (0,005°) avant tout appel réseau : on n'envoie jamais la position exacte. */
export const roundCoord = (v: number) => Math.round(v * 200) / 200;

/** Codes météo WMO → pluie / neige. */
export function fromWmo(code: number, tempC: number): Weather {
  const snow = (code >= 71 && code <= 77) || code === 85 || code === 86;
  const rain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
  return { tempC, rain, snow };
}

/** Météo en cache si elle est assez récente (par défaut 45 min) ; `Infinity` accepte une valeur périmée. */
export function readCache(maxAge = MAX_AGE): Weather | undefined {
  try { const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Cached | null; if (c && Date.now() - c.at < maxAge) return c.w; } catch { /* ignoré */ }
  return undefined;
}
/** Dernière position (déjà arrondie à ~500 m) mémorisée avec la météo. */
export function readCoords(): { lat: number; lon: number } | undefined {
  try { const c = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Cached | null; if (c && Number.isFinite(c.lat) && Number.isFinite(c.lon)) return { lat: c.lat, lon: c.lon }; } catch { /* ignoré */ }
  return undefined;
}

/** Charge la météo à la demande (Open-Meteo, sans clé). Retourne undefined hors ligne : repli sur saison + heure. */
export async function fetchWeather(lat: number, lon: number, signal?: AbortSignal): Promise<Weather | undefined> {
  const la = roundCoord(lat), lo = roundCoord(lon);
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${la}&longitude=${lo}&current=temperature_2m,weather_code`, { signal });
    if (!r.ok) return undefined;
    const j = await r.json();
    const w = fromWmo(j.current.weather_code, j.current.temperature_2m);
    localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), lat: la, lon: lo, w } satisfies Cached));
    return w;
  } catch { return undefined; }
}

/** Demande la position une seule fois, avec permission, puis charge la météo. */
export function locateAndFetch(): Promise<Weather | undefined> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(undefined);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve(fetchWeather(p.coords.latitude, p.coords.longitude)),
      () => resolve(undefined),
      { maximumAge: 3_600_000, timeout: 8000, enableHighAccuracy: false }
    );
  });
}

/**
 * Rechargement sans rien demander : si la permission de position est déjà accordée, on relit la position ; sinon on réutilise la
 * dernière position arrondie (~500 m) mémorisée. Jamais de fenêtre de permission ici.
 */
export async function refreshQuietly(): Promise<Weather | undefined> {
  try {
    const perm = await (navigator.permissions as Permissions | undefined)?.query({ name: 'geolocation' });
    if (perm?.state === 'granted' && navigator.geolocation) {
      const w = await new Promise<Weather | undefined>((resolve) => navigator.geolocation.getCurrentPosition((p) => resolve(fetchWeather(p.coords.latitude, p.coords.longitude)), () => resolve(undefined), { maximumAge: 600_000, timeout: 8000 }));
      if (w) return w;
    }
  } catch { /* permissions indisponibles */ }
  const c = readCoords();
  return c ? fetchWeather(c.lat, c.lon) : undefined;
}
