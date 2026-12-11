import { signal } from '@preact/signals';
import { liveQuery } from 'dexie';
import type { Cat } from './types';

export type IdentityMode = 'photo' | 'icon' | 'logo';
export interface Identity {
  name: string;
  kind: 'drink' | 'pastry';
  cat: Cat;
  color: string; // 'lat' | 'esp' | 'fil' | 'ice' | 'lil' ou #RRGGBB
  mode: IdentityMode;
  icon?: string; // emoji de la bibliothèque
  image?: string; // data URL (photo ou logo importé)
  mono?: boolean; // logo en monochrome (teinté de la couleur)
}

export const ICONS = ['☕', '🧋', '🍵', '🥛', '🧊', '🍫', '🍓', '🍋', '🥐', '🍪', '🍰', '🧁', '🍩', '🥧', '🍯', '🫖'];
export const FAMILY_COLORS: [string, string][] = [['lat', 'Latte'], ['esp', 'Espresso'], ['fil', 'Filtre'], ['ice', 'Glacé'], ['lil', 'Thé et chai']];
export const idKey = (name: string) => name.trim().toLowerCase();

export const identities = signal<Record<string, Identity>>({});
let started = false;
/** Branche le signal sur la table kv (une seule fois). */
export function startIdentities(db: { kv: { get: (k: string) => Promise<{ value: unknown } | undefined> } }) {
  if (started) return; started = true;
  liveQuery(() => db.kv.get('identities')).subscribe({ next: (r) => { identities.value = (r?.value as Record<string, Identity>) ?? {}; } });
}

/** Réduit une image (photo ou logo) en data URL légère pour qu'elle voyage dans la sauvegarde JSON. */
export async function toDataUrl(file: Blob, maxSide = 360): Promise<string> {
  if (file.type === 'image/svg+xml') return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(file); });
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close?.();
  return c.toDataURL(file.type === 'image/png' ? 'image/png' : 'image/jpeg', 0.85);
}
