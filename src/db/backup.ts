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

/** Remplace tout le contenu local par celui de la sauvegarde (transaction unique : tout ou rien). */
export async function importAll(db: MogeumDB, backup: Backup): Promise<{ entries: number }> {
  await db.transaction('rw', [db.entries, db.beans, db.syrups, db.tasks, db.settings, db.kv], async () => {
    await Promise.all([db.entries.clear(), db.beans.clear(), db.syrups.clear(), db.tasks.clear(), db.settings.clear(), db.kv.clear()]);
    await db.entries.bulkAdd(backup.entries as never[]);
    await db.beans.bulkAdd(unpackPhotos(backup.beans));
    await db.syrups.bulkAdd(unpackPhotos(backup.syrups));
    await db.tasks.bulkAdd(backup.tasks as never[]);
    await db.settings.bulkAdd(backup.settings as never[]);
    await db.kv.bulkAdd(backup.kv as never[]);
  });
  return { entries: backup.entries.length };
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
