import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MogeumDB } from '../../src/db/schema';
import { seedDemo, resetEmpty } from '../../src/db/seed';
import { exportAll, importAll, validateBackup } from '../../src/db/backup';
import { setKvRaw } from './helpers';

let db: MogeumDB;
const now = new Date(2026, 11, 11, 15).getTime();
beforeEach(async () => { db = new MogeumDB('bk-' + Math.random()); await seedDemo(db, now, 40); });

describe('sauvegarde JSON', () => {
  it('exporte puis réimporte à l’identique (aller-retour)', async () => {
    await setKvRaw(db, 'gear', { grinder: 0 });
    const before = { e: await db.entries.count(), b: (await db.beans.toArray()).map((x) => x.remainingG) };
    const json = JSON.parse(JSON.stringify(await exportAll(db)));
    await resetEmpty(db);
    expect(await db.entries.count()).toBe(0);
    const v = validateBackup(json);
    expect(v.ok).toBe(true);
    if (v.ok) await importAll(db, v.backup);
    expect(await db.entries.count()).toBe(before.e);
    expect((await db.beans.toArray()).map((x) => x.remainingG)).toEqual(before.b);
    expect((await db.kv.get('gear'))?.value).toEqual({ grinder: 0 });
  });
  it('refuse un fichier qui n’est pas une sauvegarde', () => {
    expect(validateBackup({ app: 'autre' }).ok).toBe(false);
    expect(validateBackup(null).ok).toBe(false);
    expect(validateBackup({ app: 'mogeum', version: 99 }).ok).toBe(false);
    expect(validateBackup({ app: 'mogeum', version: 1, entries: [{ at: 'x' }], beans: [], syrups: [], tasks: [], settings: [], kv: [] }).ok).toBe(false);
  });
  it('garde les photos en base64 puis les restitue en Blob', async () => {
    const id = (await db.beans.toArray())[0].id!;
    await db.beans.update(id, { photo: new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/jpeg' }) });
    const json = JSON.parse(JSON.stringify(await exportAll(db, true)));
    expect(String((json.beans as { photo?: string }[]).find((b) => b.photo)?.photo)).toContain('data:image/jpeg;base64,');
    const v = validateBackup(json); if (!v.ok) throw new Error(v.error);
    await importAll(db, v.backup);
    const photo = (await db.beans.get(id))?.photo;
    expect(photo).toBeTruthy();
    expect(photo!.size).toBe(4);
  });
  it('sans médias : aucune photo exportée', async () => {
    const id = (await db.beans.toArray())[0].id!;
    await db.beans.update(id, { photo: new Blob([new Uint8Array([1])], { type: 'image/jpeg' }) });
    const json = await exportAll(db, false);
    expect(JSON.stringify(json)).not.toContain('data:image');
  });
});
