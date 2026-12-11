import { liveQuery } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import { db } from '../state';

/** Petit magasin clé/valeur JSON (réglages de matériel, fêtes perso…). */
export async function getKv<T>(key: string, fallback: T): Promise<T> {
  const r = await db.kv.get(key);
  return (r?.value as T) ?? fallback;
}
export async function setKv<T>(key: string, value: T): Promise<void> { await db.kv.put({ key, value }); }

export function useKv<T>(key: string, fallback: T): [T, (v: T | ((p: T) => T)) => void] {
  const [v, setV] = useState<T>(fallback);
  useEffect(() => {
    const sub = liveQuery(() => db.kv.get(key)).subscribe({ next: (r) => setV((r?.value as T) ?? fallback) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const set = (n: T | ((p: T) => T)) => { const next = typeof n === 'function' ? (n as (p: T) => T)(v) : n; setV(next); void setKv(key, next); };
  return [v, set];
}
