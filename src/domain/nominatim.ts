import { roundCoord, type Coord } from './map';

/**
 * Recherche d'adresse OpenStreetMap Nominatim : facultative, désactivée par défaut. La requête (le texte tapé) n'est envoyée
 * qu'à la validation, jamais pendant la frappe ; aucune donnée personnelle n'est jointe. Le navigateur ne laisse pas fixer
 * l'User-Agent : le serveur identifie l'application par l'en-tête Referer (origine du site), par défaut.
 */
export const NOMINATIM_HOST = 'nominatim.openstreetmap.org';
export const MIN_GAP_MS = 1100; // la politique d'usage demande au plus 1 requête par seconde

export function nominatimUrl(query: string, limit = 5, lang = 'fr'): string | null {
  const q = query.trim().replace(/\s+/g, ' ').slice(0, 200);
  if (q.length < 3) return null;
  const p = new URLSearchParams({ q, format: 'jsonv2', limit: String(Math.max(1, Math.min(8, limit))), 'accept-language': lang });
  return `https://${NOMINATIM_HOST}/search?${p.toString()}`;
}

export interface GeoHit { name: string; label: string; coord: Coord }

/** Lit une réponse Nominatim (jsonv2) ; ignore tout ce qui n'a pas de coordonnées valides. Positions arrondies à 100 m. */
export function parseNominatim(json: unknown): GeoHit[] {
  if (!Array.isArray(json)) return [];
  const out: GeoHit[] = [];
  for (const r of json) {
    const x = r as { lat?: unknown; lon?: unknown; name?: unknown; display_name?: unknown } | null;
    const lat = parseFloat(String(x?.lat)), lon = parseFloat(String(x?.lon));
    if (!x || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    const label = typeof x.display_name === 'string' ? x.display_name.slice(0, 160) : '';
    const name = (typeof x.name === 'string' && x.name.trim()) || label.split(',')[0].trim();
    if (!name) continue;
    out.push({ name: name.slice(0, 80), label, coord: roundCoord(lat, lon) });
  }
  return out;
}

/** Combien de millisecondes attendre avant la prochaine requête autorisée (0 = tout de suite). */
export function waitMs(lastAt: number | null, now: number, gap = MIN_GAP_MS): number {
  return lastAt == null ? 0 : Math.max(0, lastAt + gap - now);
}
/** Limiteur : `take` renvoie le délai à respecter et réserve le créneau. */
export function makeLimiter(gap = MIN_GAP_MS) {
  let last: number | null = null;
  return { take(now: number): number { const w = waitMs(last, now, gap); last = now + w; return w; } };
}
