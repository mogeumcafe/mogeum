import type { MogeumDB } from '../../src/db/schema';
export const setKvRaw = (db: MogeumDB, key: string, value: unknown) => db.kv.put({ key, value });
