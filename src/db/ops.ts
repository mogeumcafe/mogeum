import type { MogeumDB } from './schema';
import type { Entry } from '../domain/types';

/** Enregistre une boisson et met à jour le stock dans la même transaction (CLAUDE.md §5). */
export async function saveEntry(db: MogeumDB, entry: Entry): Promise<number> {
  return db.transaction('rw', db.entries, db.beans, db.syrups, async () => {
    const id = await db.entries.add(entry);
    if (entry.beanId && entry.doseG) {
      const b = await db.beans.get(entry.beanId);
      if (b) await db.beans.update(entry.beanId, { remainingG: Math.max(0, b.remainingG - entry.doseG) });
    }
    if (entry.syrupId && entry.syrupMl) {
      const s = await db.syrups.get(entry.syrupId);
      if (s) await db.syrups.update(entry.syrupId, { remainingMl: Math.max(0, s.remainingMl - entry.syrupMl) });
    }
    return id as number;
  });
}

export async function deleteEntry(db: MogeumDB, id: number): Promise<void> {
  await db.transaction('rw', db.entries, db.beans, db.syrups, async () => {
    const e = await db.entries.get(id);
    if (!e) return;
    if (e.beanId && e.doseG) { const b = await db.beans.get(e.beanId); if (b) await db.beans.update(e.beanId, { remainingG: Math.min(b.weightG, b.remainingG + e.doseG) }); }
    if (e.syrupId && e.syrupMl) { const s = await db.syrups.get(e.syrupId); if (s) await db.syrups.update(e.syrupId, { remainingMl: Math.min(s.volumeMl, s.remainingMl + e.syrupMl) }); }
    await db.entries.delete(id);
  });
}

export async function markTask(db: MogeumDB, key: string, done: boolean, now = Date.now()): Promise<void> {
  const t = await db.tasks.where('key').equals(key).first();
  if (!t?.id) return;
  // « Défaire » : on remet la dernière date connue avant aujourd'hui (la tâche redevient en retard).
  await db.tasks.update(t.id, { lastDoneAt: done ? now : now - (t.everyDays + 1) * 86_400_000 });
}

export type { Entry };
