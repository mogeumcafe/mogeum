/** Rappel de sauvegarde : les données ne vivent que sur l'iPhone. Rappel tous les 30 jours, repoussable de 7 jours. */
export interface BackupMeta { lastBackupAt?: number; firstSeenAt?: number; snoozedUntil?: number }
export const REMIND_EVERY_DAYS = 30;
export const SNOOZE_DAYS = 7;
const DAY = 86_400_000;

/** Depuis quand compter : la dernière sauvegarde, sinon le premier usage. Jamais de rappel sans données ni sans repère. */
export function shouldRemind(m: BackupMeta, now: number, entryCount: number): boolean {
  if (entryCount <= 0) return false;
  if (m.snoozedUntil && now < m.snoozedUntil) return false;
  const since = m.lastBackupAt ?? m.firstSeenAt;
  if (since === undefined) return false;
  return now - since >= REMIND_EVERY_DAYS * DAY;
}

export const daysSince = (t: number | undefined, now: number) => (t === undefined ? undefined : Math.floor((now - t) / DAY));

const KEY = 'mogeum-backup-meta';
export function readMeta(now: number): BackupMeta {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) ?? '{}') as BackupMeta;
    if (m.firstSeenAt === undefined) { m.firstSeenAt = now; localStorage.setItem(KEY, JSON.stringify(m)); }
    return m;
  } catch { return { firstSeenAt: now }; }
}
export function writeMeta(p: Partial<BackupMeta>, now: number): BackupMeta {
  const m = { ...readMeta(now), ...p };
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* indisponible */ }
  return m;
}
