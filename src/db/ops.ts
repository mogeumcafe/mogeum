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

/**
 * Modifie une entrée du carnet et rectifie le stock d'un seul bloc : on rend l'ancienne quantité,
 * on retire la nouvelle (bornes 0 et contenance). Aucune utilisation de machine en plus (HANDOFF lot A).
 */
export async function updateEntry(db: MogeumDB, id: number, patch: Partial<Entry>): Promise<void> {
  await db.transaction('rw', db.entries, db.beans, db.syrups, async () => {
    const old = await db.entries.get(id);
    if (!old) return;
    // On relit l'entrée dans la transaction : une note ou des étoiles posées entre-temps ne sont jamais écrasées.
    const next: Entry = { ...old, ...patch, id };
    const adjust = async (table: 'beans' | 'syrups', oldId?: number, oldQ?: number, newId?: number, newQ?: number) => {
      const cap = table === 'beans' ? 'weightG' : 'volumeMl';
      const rem = table === 'beans' ? 'remainingG' : 'remainingMl';
      const tb = db[table] as unknown as import('dexie').Table<Record<string, number>, number>;
      if (oldId && oldQ) { const r = await tb.get(oldId); if (r) await tb.update(oldId, { [rem]: Math.min(r[cap], r[rem] + oldQ) }); }
      if (newId && newQ) { const r = await tb.get(newId); if (r) await tb.update(newId, { [rem]: Math.max(0, r[rem] - newQ) }); }
    };
    await adjust('beans', old.beanId, old.doseG, next.beanId, next.doseG);
    await adjust('syrups', old.syrupId, old.syrupMl, next.syrupId, next.syrupMl);
    await db.entries.put({ ...next, id });
  });
}

export async function markTask(db: MogeumDB, key: string, done: boolean, now = Date.now()): Promise<void> {
  const t = await db.tasks.where('key').equals(key).first();
  if (!t?.id) return;
  // « Défaire » : on remet la dernière date connue avant aujourd'hui (la tâche redevient en retard).
  await db.tasks.update(t.id, { lastDoneAt: done ? now : now - (t.everyDays + 1) * 86_400_000 });
}

export type { Entry };
