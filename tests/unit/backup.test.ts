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
  it('une sauvegarde sans boisson fusionne sans rien effacer (Mes recettes survivent)', async () => {
    await setKvRaw(db, 'myrecipes', [{ id: 'r1', name: 'Chai maison' }]);
    const n = await db.entries.count();
    const v = validateBackup({ app: 'mogeum', version: 1, entries: [], beans: [], syrups: [], tasks: [], settings: [], kv: [{ key: 'favplaces', value: [] }] });
    if (!v.ok) throw new Error(v.error);
    const r = await importAll(db, v.backup);
    expect(r.merged).toBe(true);
    expect(await db.entries.count()).toBe(n);
    expect((await db.kv.get('myrecipes'))?.value).toEqual([{ id: 'r1', name: 'Chai maison' }]);
    expect(await db.kv.get('favplaces')).toBeTruthy();
  });
  it('fusion : tâches par clé (pas de doublon), réglages champ à champ, listes réunies', async () => {
    await setKvRaw(db, 'favplaces', [{ name: 'Joon', city: 'Paris' }]);
    const nb = await db.tasks.count(); const k = (await db.tasks.toArray())[0]?.key ?? 'rin';
    const v = validateBackup({ app: 'mogeum', version: 1, entries: [], beans: [], syrups: [], tasks: [{ key: k, title: 'x', where: 'y', everyDays: 1, lastDoneAt: 1 }], settings: [], kv: [{ key: 'favplaces', value: [{ name: 'Tanat', city: 'Paris' }, { name: 'joon', city: 'Paris' }] }] });
    if (!v.ok) throw new Error(v.error);
    await importAll(db, v.backup);
    expect(await db.tasks.count()).toBe(nb);
    expect(((await db.kv.get('favplaces'))?.value as { name: string }[]).map((x) => x.name)).toEqual(['Joon', 'Tanat']);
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

describe('fusion profonde', () => {
  it('le matériel local survit à l’import d’un matériel partiel', async () => {
    const { mergeKvValue } = await import('../../src/db/backup');
    const r = mergeKvValue({ own: { a: true, 'c-x': true }, grind: { esp: 9, v60: 22 }, grinder: 'c5' }, { own: { a: false }, grind: { esp: 10 } }) as { own: Record<string, boolean>; grind: Record<string, number>; grinder: string };
    const pair = mergeKvValue({ baskets: { dn: [18, 36] } }, { baskets: { dn: [18, 40] } }) as { baskets: { dn: number[] } };
    expect(pair.baskets.dn).toEqual([18, 40]);
    expect(r.own['c-x']).toBe(true); expect(r.own.a).toBe(false); expect(r.grind).toEqual({ esp: 10, v60: 22 }); expect(r.grinder).toBe('c5');
  });
});

describe('export complet pour une mise à jour', () => {
  it('aller-retour : sachets archivés et en stock, sirops, recettes, adresses, réglages', async () => {
    const id = (await db.beans.toArray())[0].id!;
    await db.beans.update(id, { archived: true, process: 'Natural', notes: 'Fruits rouges', bestBefore: '2027-03-01' });
    await setKvRaw(db, 'myrecipes', [{ id: 'r1', name: 'Chai maison', steps: [], createdAt: 1 }]);
    await setKvRaw(db, 'favplaces', [{ name: 'Joon', city: 'Paris' }]);
    const before = { beans: await db.beans.count(), syrups: await db.syrups.count(), archived: (await db.beans.toArray()).filter((b) => b.archived).length };
    const json = JSON.parse(JSON.stringify(await exportAll(db, true)));
    await resetEmpty(db);
    const v = validateBackup(json); if (!v.ok) throw new Error(v.error);
    await importAll(db, v.backup);
    expect(await db.beans.count()).toBe(before.beans);
    expect(await db.syrups.count()).toBe(before.syrups);
    const back = await db.beans.get(id);
    expect(back?.archived).toBe(true); expect(back?.process).toBe('Natural'); expect(back?.bestBefore).toBe('2027-03-01');
    expect((await db.beans.toArray()).filter((b) => b.archived).length).toBe(before.archived);
    expect((await db.kv.get('myrecipes'))?.value).toEqual([{ id: 'r1', name: 'Chai maison', steps: [], createdAt: 1 }]);
    expect(await db.kv.get('favplaces')).toBeTruthy();
  });
});
