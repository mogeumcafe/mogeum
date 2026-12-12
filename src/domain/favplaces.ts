/** Adresses préférées : une liste à soi, indépendante des visites (on peut aimer un lieu avant d'y avoir noté une boisson). */
export interface FavPlace { name: string; city?: string }

export function addFav(list: FavPlace[], name: string, city?: string): FavPlace[] {
  const n = name.trim();
  if (!n || list.some((f) => f.name.toLowerCase() === n.toLowerCase())) return list;
  return [...list, { name: n, city: city?.trim() || undefined }];
}
export const removeFav = (list: FavPlace[], name: string) => list.filter((f) => f.name !== name);

/** Noms proposés dans Préparer : favoris d'abord, puis les lieux déjà visités, sans doublon. */
export function placeSuggestions(favs: FavPlace[], visited: string[]): string[] {
  const seen = new Set<string>(); const out: string[] = [];
  for (const n of [...favs.map((f) => f.name), ...visited]) { const k = n.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(n); } }
  return out;
}
