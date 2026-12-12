import { sanitizeSvg } from './svgsafe';

/**
 * Une sauvegarde importée n'est pas une source de confiance : on ne garde que les clés connues, et on revalide
 * ce qui finit dans du HTML, une image ou une couleur (SVG d'accessoire, images d'identité, couleurs, carte en ligne).
 */
const KEYS = new Set(['favplaces', 'fields', 'gear', 'identities', 'lemurcustom', 'lemurlook', 'maponline', 'geosearch', 'autocostumes', 'myrecipes', 'mythemes', 'placecoords', 'recipes', 'timers', 'tools', 'wishlist']);
const HEX = /^#[0-9a-fA-F]{6}$/;
const FAMILY = /^(lat|esp|fil|ice|lil)$/;
const IMG = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
const SLOTS = new Set(['head', 'neck', 'hand']);

export const safeColor = (c: unknown, fallback = '#FF8A5C') => (typeof c === 'string' && HEX.test(c) ? c : fallback);

function cleanIdentities(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out: Record<string, unknown> = {};
  for (const [k, raw] of Object.entries(v as Record<string, unknown>)) {
    if (!raw || typeof raw !== 'object') continue;
    const i = { ...(raw as Record<string, unknown>) };
    if (typeof i.color !== 'string' || !(FAMILY.test(i.color) || HEX.test(i.color))) i.color = 'lat';
    if (i.image !== undefined && !(typeof i.image === 'string' && IMG.test(i.image) && i.image.length < 2_000_000)) delete i.image;
    out[k] = i;
  }
  return out;
}

function cleanAccessory(v: unknown): unknown {
  const a = v as { markup?: unknown; viewBox?: unknown; slot?: unknown } | null;
  if (!a || typeof a.markup !== 'string' || typeof a.viewBox !== 'string' || typeof a.slot !== 'string' || !SLOTS.has(a.slot)) return null;
  const r = sanitizeSvg(`<svg viewBox="${a.viewBox.replace(/"/g, '')}">${a.markup}</svg>`);
  return r.ok ? { markup: r.markup, viewBox: r.viewBox, slot: a.slot } : null;
}

export function sanitizeKv(rows: unknown[]): { key: string; value: unknown }[] {
  const out: { key: string; value: unknown }[] = [];
  for (const r of rows) {
    const row = r as { key?: unknown; value?: unknown } | null;
    if (!row || typeof row.key !== 'string' || !KEYS.has(row.key)) continue;
    if (row.key === 'maponline') { out.push({ key: row.key, value: false }); continue; } // jamais activé par un fichier
    if (row.key === 'geosearch') { out.push({ key: row.key, value: false }); continue; } // la recherche d'adresse n'est jamais activée par un fichier
    if (row.key === 'autocostumes') { if (row.value === false) out.push({ key: row.key, value: false }); continue; }
    if (row.key === 'identities') { out.push({ key: row.key, value: cleanIdentities(row.value) }); continue; }
    if (row.key === 'lemurcustom') { const a = cleanAccessory(row.value); out.push({ key: row.key, value: a }); continue; }
    out.push({ key: row.key, value: row.value });
  }
  return out;
}
