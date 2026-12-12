import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MogeumDB } from '../../src/db/schema';
import { seedDemo, resetEmpty } from '../../src/db/seed';
import { saveEntry, deleteEntry, updateEntry, markTask } from '../../src/db/ops';

let db: MogeumDB;
const now = new Date(2026, 11, 11, 15).getTime();
beforeEach(async () => { db = new MogeumDB('test-' + Math.random()); await seedDemo(db, now, 60); });

describe('db', () => {
  it('seed crée un carnet réaliste', async () => {
    expect(await db.entries.count()).toBeGreaterThan(60);
    expect(await db.beans.count()).toBe(6);
  });
  it('enregistrer met à jour le stock (café et sirop) dans la même transaction', async () => {
    const bean = (await db.beans.toArray())[0]; const syrup = (await db.syrups.toArray())[0];
    const before = { g: bean.remainingG, ml: syrup.remainingMl };
    const id = await saveEntry(db, { at: now, drink: 'Latte vanille', cat: 'latte', where: 'home', beanId: bean.id, doseG: 18, syrupId: syrup.id, syrupMl: 15 });
    expect((await db.beans.get(bean.id!))!.remainingG).toBe(before.g - 18);
    expect((await db.syrups.get(syrup.id!))!.remainingMl).toBe(before.ml - 15);
    await deleteEntry(db, id);
    expect((await db.beans.get(bean.id!))!.remainingG).toBe(before.g);
  });
  it('modifier une entrée rectifie le stock : 18 g → 17 g, sirop 2,5 ml retiré', async () => {
    const bean = (await db.beans.toArray())[0]; const syrup = (await db.syrups.toArray())[0];
    const id = await saveEntry(db, { at: now, drink: 'Latte vanille', cat: 'latte', where: 'home', beanId: bean.id, doseG: 18, syrupId: syrup.id, syrupMl: 2.5 });
    const b1 = (await db.beans.get(bean.id!))!.remainingG; const s1 = (await db.syrups.get(syrup.id!))!.remainingMl;
    const e = (await db.entries.get(id))!;
    await updateEntry(db, id, { ...e, doseG: 17, syrupId: undefined, syrupMl: undefined });
    expect((await db.beans.get(bean.id!))!.remainingG).toBe(b1 + 1);
    expect((await db.syrups.get(syrup.id!))!.remainingMl).toBe(s1 + 2.5);
    expect((await db.entries.get(id))!.doseG).toBe(17);
  });
  it('modifier garde la note, le ressenti et les étoiles posés entre-temps', async () => {
    const bean = (await db.beans.toArray())[0];
    const id = await saveEntry(db, { at: now, drink: 'Espresso', cat: 'espresso', where: 'home', beanId: bean.id, doseG: 18 });
    await db.entries.update(id, { rating: 4, note: 'très bon', taste: ['équilibré'] });
    await updateEntry(db, id, { doseG: 18.5 });
    const e = (await db.entries.get(id))!;
    expect(e.rating).toBe(4); expect(e.note).toBe('très bon'); expect(e.taste).toEqual(['équilibré']); expect(e.doseG).toBe(18.5);
  });
  it('ne descend jamais sous zéro', async () => {
    const bean = (await db.beans.toArray())[2];
    await db.beans.update(bean.id!, { remainingG: 5 });
    await saveEntry(db, { at: now, drink: 'Espresso', cat: 'espresso', where: 'home', beanId: bean.id, doseG: 18 });
    expect((await db.beans.get(bean.id!))!.remainingG).toBe(0);
  });
  it('« Fait » remet à jour la tâche d’entretien', async () => {
    await markTask(db, 'meu', true, now);
    expect((await db.tasks.where('key').equals('meu').first())!.lastDoneAt).toBe(now);
  });
  it('état vide', async () => { await resetEmpty(db); expect(await db.entries.count()).toBe(0); });
});
