import type { MogeumDB } from './schema';
import { safeColor, sanitizeKv } from '../domain/kvsafe';

export const BACKUP_VERSION = 1;

type Json = Record<string, unknown>;
export interface Backup {
  app: 'mogeum'; version: number; exportedAt: string; media: boolean;
  entries: Json[]; beans: Json[]; syrups: Json[]; tasks: Json[]; settings: Json[]; kv: Json[];
}

const blobToDataUrl = async (b: Blob) => {
  const bytes = new Uint8Array(await b.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${b.type || 'image/jpeg'};base64,${btoa(bin)}`;
};
const dataUrlToBlob = (u: string) => { const [h, d] = u.split(','); const mime = /data:([^;]+)/.exec(h)?.[1] ?? 'image/jpeg'; const bin = atob(d); const a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); };

async function packPhotos<T extends { photo?: Blob }>(rows: T[], media: boolean): Promise<Json[]> {
  return Promise.all(rows.map(async (r) => {
    const { photo, ...rest } = r;
    return { ...rest, ...(media && photo ? { photo: await blobToDataUrl(photo) } : {}) } as Json;
  }));
}

/** Exporte tout le carnet en JSON. Les photos sont incluses (base64) seulement si media = true. */
export async function exportAll(db: MogeumDB, media = true): Promise<Backup> {
  return {
    app: 'mogeum', version: BACKUP_VERSION, exportedAt: new Date().toISOString(), media,
    entries: (await db.entries.toArray()) as unknown as Json[],
    beans: await packPhotos(await db.beans.toArray(), media),
    syrups: await packPhotos(await db.syrups.toArray(), media),
    tasks: (await db.tasks.toArray()) as unknown as Json[],
    settings: (await db.settings.toArray()) as unknown as Json[],
    kv: (await db.kv.toArray()) as unknown as Json[]
  };
}

export function validateBackup(x: unknown): { ok: true; backup: Backup } | { ok: false; error: string } {
  const b = x as Partial<Backup> | null;
  if (!b || typeof b !== 'object' || b.app !== 'mogeum') return { ok: false, error: 'Ce fichier n’est pas une sauvegarde MOGEUM.' };
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) return { ok: false, error: 'Version de sauvegarde inconnue : mets l’app à jour.' };
  for (const k of ['entries', 'beans', 'syrups', 'tasks', 'settings', 'kv'] as const) if (!Array.isArray(b[k])) return { ok: false, error: `Sauvegarde incomplète : « ${k} » manquant.` };
  if ((b.entries as Json[]).some((e) => typeof e.at !== 'number' || typeof e.drink !== 'string')) return { ok: false, error: 'Des entrées du carnet sont invalides.' };
  // Une sauvegarde n'est pas une source de confiance : couleurs, images et accessoires sont revalidés.
  const fix = (rows: Json[]) => rows.map((r) => ('color' in r ? { ...r, color: safeColor((r as { color?: unknown }).color) } : r));
  const settings = (b.settings as Json[]).map((s) => { const x = { ...s } as Json & { accent?: unknown }; if (x.accent !== undefined && !(typeof x.accent === 'string' && /^#[0-9a-fA-F]{6}$/.test(x.accent))) delete x.accent; return x; });
  return { ok: true, backup: { ...(b as Backup), beans: fix(b.beans as Json[]), syrups: fix(b.syrups as Json[]), settings, kv: sanitizeKv(b.kv as unknown[]) as unknown as Json[] } };
}

function unpackPhotos<T>(rows: Json[]): T[] {
  return rows.map((r) => { const { photo, ...rest } = r as Json & { photo?: unknown }; return { ...rest, ...(typeof photo === 'string' ? { photo: dataUrlToBlob(photo) } : {}) } as T; });
}

/** Une sauvegarde sans aucune entrée (ex. perso.json : matériel, recettes, adresses) est partielle : elle se fusionne sans rien effacer. */
export const isPartialBackup = (b: Backup) => b.entries.length === 0;

/** Fusion de valeurs kv : listes réunies sans doublon (par id, sinon par nom, sinon par contenu), objets fusionnés clé à clé, le reste remplacé. */
export function mergeKvValue(old: unknown, inc: unknown, depth = 0): unknown {
  if (Array.isArray(old) && Array.isArray(inc)) {
    // Paires de nombres de taille fixe (panier : dose et sortie ; position : lat et lng) : la valeur du fichier remplace.
    if ([...old, ...inc].every((x) => typeof x === 'number')) return inc;
    const id = (x: unknown) => { const o = x as { id?: unknown; name?: unknown } | null; return typeof o === 'object' && o ? String(o.id ?? o.name ?? JSON.stringify(x)).toLowerCase() : String(x); };
    const seen = new Set(old.map(id));
    return [...old, ...inc.filter((x) => !seen.has(id(x)))];
  }
  if (old && inc && typeof old === 'object' && typeof inc === 'object' && !Array.isArray(old) && !Array.isArray(inc)) {
    // Un niveau plus bas aussi (matériel : own, grind, baskets, doses ; réglages : listes de fêtes et d'anniversaires).
    const out: Record<string, unknown> = { ...(old as object) };
    for (const [k, v] of Object.entries(inc as object)) { const o = out[k]; out[k] = (Array.isArray(o) && Array.isArray(v)) || (o && v && typeof o === 'object' && typeof v === 'object' && !Array.isArray(o) && !Array.isArray(v) && depth < 2) ? mergeKvValue(o, v, depth + 1) : v; }
    return out;
  }
  return inc;
}

/** Sauvegarde complète : remplace tout le contenu local (transaction unique : tout ou rien). Sauvegarde sans boisson : complète l'existant sans rien supprimer ni écraser d'identifiant. */
export async function importAll(db: MogeumDB, backup: Backup): Promise<{ entries: number; merged: boolean }> {
  const merged = isPartialBackup(backup);
  await db.transaction('rw', [db.entries, db.beans, db.syrups, db.tasks, db.settings, db.kv], async () => {
    if (!merged) {
      await Promise.all([db.entries.clear(), db.beans.clear(), db.syrups.clear(), db.tasks.clear(), db.settings.clear(), db.kv.clear()]);
      await db.entries.bulkAdd(backup.entries as never[]);
      await db.beans.bulkAdd(unpackPhotos(backup.beans));
      await db.syrups.bulkAdd(unpackPhotos(backup.syrups));
      await db.tasks.bulkAdd(backup.tasks as never[]);
      await db.settings.bulkAdd(backup.settings as never[]);
      await db.kv.bulkAdd(backup.kv as never[]);
      return;
    }
    // Fusion : jamais d'écrasement par identifiant (les entrées existantes pointent vers leurs sachets).
    const noId = <T extends object>(r: T) => { const { id: _id, ...rest } = r as T & { id?: unknown }; return rest; };
    const haveBeans = new Set((await db.beans.toArray()).map((b) => `${b.name}|${b.roaster}`.toLowerCase()));
    for (const b of unpackPhotos<{ name: string; roaster: string }>(backup.beans)) if (!haveBeans.has(`${b.name}|${b.roaster}`.toLowerCase())) await db.beans.add(noId(b) as never);
    const haveSyrups = new Set((await db.syrups.toArray()).map((b) => b.name.toLowerCase()));
    for (const b of unpackPhotos<{ name: string }>(backup.syrups)) if (!haveSyrups.has(b.name.toLowerCase())) await db.syrups.add(noId(b) as never);
    for (const t of backup.tasks as { key: string }[]) { const cur = await db.tasks.where('key').equals(t.key).first(); if (!cur) await db.tasks.add(noId(t) as never); }
    for (const st of backup.settings as { key: string }[]) { const cur = await db.settings.get(st.key); await db.settings.put((cur ? mergeKvValue(cur, st) : st) as never); }
    for (const row of backup.kv as { key: string; value: unknown }[]) { const cur = await db.kv.get(row.key); await db.kv.put({ key: row.key, value: cur ? mergeKvValue(cur.value, row.value) : row.value } as never); }
  });
  return { entries: backup.entries.length, merged };
}

export const backupFileName = (d = new Date()) => `mogeum-${d.toISOString().slice(0, 10)}.json`;

/** Télécharge (ou partage sur iOS) le fichier de sauvegarde. */
export async function downloadBackup(db: MogeumDB, media = true) {
  const json = JSON.stringify(await exportAll(db, media));
  const file = new File([json], backupFileName(), { type: 'application/json' });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: 'Sauvegarde MOGEUM' }); return; } catch { /* annulé : on télécharge */ } }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a'); a.href = url; a.download = file.name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
