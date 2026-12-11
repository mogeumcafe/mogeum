import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { MogeumDB } from '../../src/db/schema';
import { seedDemo, resetEmpty } from '../../src/db/seed';
import { saveEntry, deleteEntry, markTask } from '../../src/db/ops';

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
