import { makeLimiter, nominatimUrl, parseNominatim, type GeoHit } from '../domain/nominatim';

const limiter = makeLimiter();

/** Recherche d'adresse à la demande (appelée seulement à la validation, et seulement si le réglage est activé). */
export async function searchAddress(query: string, signal?: AbortSignal): Promise<GeoHit[] | null> {
  const url = nominatimUrl(query);
  if (!url) return [];
  const wait = limiter.take(Date.now());
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  try {
    const r = await fetch(url, { signal }); // pas de referrerPolicy : le Referer par défaut identifie l'application
    if (!r.ok) return null;
    return parseNominatim(await r.json());
  } catch { return null; }
}
