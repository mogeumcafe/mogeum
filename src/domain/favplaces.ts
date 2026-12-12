/** Adresses préférées : une liste à soi, indépendante des visites (on peut aimer un lieu avant d'y avoir noté une boisson). */
export type PlaceKind = 'cafe' | 'roaster' | 'shop';
export const KIND_LABEL: Record<PlaceKind, string> = { cafe: 'Café', roaster: 'Torréfacteur', shop: 'Boutique' };
export interface FavPlace { name: string; city?: string; kind?: PlaceKind }

/** Clé de comparaison d'un lieu : sans casse ni espaces superflus. */
export const placeKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();
const KINDS: PlaceKind[] = ['cafe', 'roaster', 'shop'];
export const isKind = (k: unknown): k is PlaceKind => KINDS.includes(k as PlaceKind);
/** Les anciennes données n'ont pas de type : c'est un café. */
export const favKind = (f: FavPlace): PlaceKind => (isKind(f.kind) ? f.kind : 'cafe');

/** Migration douce : lit une liste enregistrée (peut être ancienne ou abîmée) sans rien perdre de valide. */
export function normalizeFavs(raw: unknown): FavPlace[] {
  if (!Array.isArray(raw)) return [];
  const out: FavPlace[] = [];
  for (const r of raw) {
    const x = r as Partial<FavPlace> | null;
    if (!x || typeof x.name !== 'string' || !x.name.trim() || out.some((f) => placeKey(f.name) === placeKey(x.name!))) continue;
    out.push({ name: x.name.trim(), city: typeof x.city === 'string' && x.city.trim() ? x.city.trim() : undefined, kind: favKind(x as FavPlace) });
  }
  return out;
}

export function addFav(list: FavPlace[], name: string, city?: string, kind?: PlaceKind): FavPlace[] {
  const n = name.trim();
  if (!n || list.some((f) => placeKey(f.name) === placeKey(n))) return list;
  return [...list, { name: n, city: city?.trim() || undefined, ...(kind ? { kind } : {}) }];
}
export const removeFav = (list: FavPlace[], name: string) => list.filter((f) => placeKey(f.name) !== placeKey(name));
/** Change le type d'un favori (insensible à la casse). */
export const setFavKind = (list: FavPlace[], name: string, kind: PlaceKind) => list.map((f) => (placeKey(f.name) === placeKey(name) ? { ...f, kind } : f));

/** Noms proposés dans Préparer : favoris d'abord, puis les lieux déjà visités, sans doublon. */
export function placeSuggestions(favs: FavPlace[], visited: string[]): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const n of [...favs.map((f) => f.name), ...visited]) { const k = n.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(n); } }
  return out;
}
