import type { FavPlace } from './favplaces';
import type { MyRecipe, MyStep } from './myrecipes';
import { cleanRecipe } from './myrecipes';
import { parseProfile, type ToolProfile } from '../data/gear';

export type ImportKind = 'favplaces' | 'recipes' | 'tools' | 'wishlist' | 'gear' | 'backup';
export interface WishItem { id: string; name: string; price: number; weightG: number }
export type ImportResult =
  | { ok: true; kind: 'favplaces'; items: FavPlace[] }
  | { ok: true; kind: 'recipes'; items: MyRecipe[] }
  | { ok: true; kind: 'tools'; items: { name: string; cat: string }[] }
  | { ok: true; kind: 'wishlist'; items: WishItem[] }
  | { ok: true; kind: 'gear'; profile: ToolProfile }
  | { ok: true; kind: 'backup'; json: unknown }
  | { ok: false; error: string };

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const pos = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : undefined);
const MAX_ITEMS = 200;

/** Lit un fichier JSON d'import. Le champ « type » dit de quoi il s'agit ; une sauvegarde complète ou un profil d'outil sont reconnus tels quels. */
export function parseImport(text: string): ImportResult {
  let j: unknown;
  try { j = JSON.parse(text); } catch { return { ok: false, error: 'Fichier JSON illisible.' }; }
  if (typeof j !== 'object' || j === null) return { ok: false, error: 'Le JSON doit être un objet.' };
  const o = j as Record<string, unknown>;
  if (o.app === 'mogeum') return { ok: true, kind: 'backup', json: j };
  if ('outil' in o) { const r = parseProfile(text); return r.ok ? { ok: true, kind: 'gear', profile: r.profile } : { ok: false, error: r.error }; }
  const items = Array.isArray(o.items) ? o.items.slice(0, MAX_ITEMS) : null;
  if (!items) return { ok: false, error: 'Il manque « type » et « items » (voir les modèles).' };
  switch (o.type) {
    case 'favplaces': {
      const out = items.map((x) => ({ name: str((x as Record<string, unknown>)?.name, 80), city: str((x as Record<string, unknown>)?.city, 40) || undefined })).filter((x) => x.name);
      return out.length ? { ok: true, kind: 'favplaces', items: out } : { ok: false, error: 'Aucune adresse valide (« name » requis).' };
    }
    case 'recipes': {
      const out: MyRecipe[] = [];
      items.forEach((x, i) => {
        const r = x as Record<string, unknown>;
        const steps: MyStep[] = Array.isArray(r.steps) ? (r.steps as unknown[]).slice(0, 40).map((s) => {
          const q = s as Record<string, unknown>;
          return { text: str(q?.text, 200), withPrev: q?.withPrev === true, timerS: pos(q?.timerS) };
        }) : [];
        const c = cleanRecipe({ id: `imp-${Date.now().toString(36)}-${i}`, name: str(r.name, 60), steps, createdAt: Date.now() });
        if (c) out.push(c);
      });
      return out.length ? { ok: true, kind: 'recipes', items: out } : { ok: false, error: 'Aucune recette valide (« name » et au moins une étape « text »).' };
    }
    case 'tools': {
      const out = items.map((x) => ({ name: str((x as Record<string, unknown>)?.name, 60), cat: str((x as Record<string, unknown>)?.cat, 40) || 'Autre' })).filter((x) => x.name);
      return out.length ? { ok: true, kind: 'tools', items: out } : { ok: false, error: 'Aucun outil valide (« name » requis).' };
    }
    case 'wishlist': {
      const out: WishItem[] = [];
      items.forEach((x, i) => { const r = x as Record<string, unknown>; const name = str(r?.name, 60), price = pos(r?.price), weightG = pos(r?.weightG); if (name && price && weightG) out.push({ id: `imp-${Date.now().toString(36)}-${i}`, name, price, weightG }); });
      return out.length ? { ok: true, kind: 'wishlist', items: out } : { ok: false, error: 'Aucun paquet valide (« name », « price », « weightG » requis).' };
    }
    default: return { ok: false, error: 'Type inconnu. Types acceptés : favplaces, recipes, tools, wishlist.' };
  }
}

export const TEMPLATES: Record<'favplaces' | 'recipes' | 'tools' | 'wishlist', { title: string; json: string }> = {
  favplaces: { title: 'Adresses préférées', json: JSON.stringify({ type: 'favplaces', items: [{ name: 'Joon', city: 'Paris' }] }, null, 2) },
  recipes: { title: 'Recettes', json: JSON.stringify({ type: 'recipes', items: [{ name: 'Latte maison', steps: [{ text: 'Moudre le café', timerS: 20 }, { text: 'Faire mousser le lait', withPrev: true, timerS: 30 }, { text: 'Verser' }] }] }, null, 2) },
  tools: { title: 'Matériel hors catalogue', json: JSON.stringify({ type: 'tools', items: [{ name: 'Siphon', cat: 'Méthodes café' }] }, null, 2) },
  wishlist: { title: 'Wishlist de grains', json: JSON.stringify({ type: 'wishlist', items: [{ name: 'Kenya AA', price: 15, weightG: 250 }] }, null, 2) }
};
