import { useState } from 'preact/hooks';
import { db, now, useLive } from '../../state';
import { downloadBackup } from '../../db/backup';
import { daysSince, readMeta, shouldRemind, SNOOZE_DAYS, writeMeta } from '../../domain/backupReminder';
import { LemurFace } from '../../components/Lemur';

/** Rappel mensuel d'export : l'app est locale, une sauvegarde est la seule protection contre un téléphone perdu. */
export function BackupReminder() {
  const total = useLive(() => db.entries.count()) ?? 0;
  const [, bump] = useState(0);
  const meta = readMeta(Date.now()); // relu à chaque rendu : un export fait depuis Réglages le fait disparaître
  const [msg, setMsg] = useState('');
  const t = now.value;
  if (!shouldRemind(meta, t, total)) return msg ? <p class="muted small" role="status" style="margin:6px 16px">{msg}</p> : null;
  const d = daysSince(meta.lastBackupAt ?? meta.firstSeenAt, t);
  return (
    <section class="block">
      <div class="watch-row">
        <LemurFace mood="worry" />
        <span class="grow"><b>Pense à sauvegarder</b><span class="small muted">{meta.lastBackupAt ? `Dernière sauvegarde il y a ${d} jours` : `Aucune sauvegarde depuis ${d} jours`} · tes données ne sont que sur cet iPhone</span></span>
      </div>
      <div class="detail-actions" style="padding:0 4px">
        <button class="btn btn-primary small-btn" onClick={async () => { await downloadBackup(db); writeMeta({ lastBackupAt: Date.now(), snoozedUntil: undefined }, Date.now()); bump((n) => n + 1); setMsg('Sauvegarde exportée. Range-la dans Fichiers ou iCloud.'); }}>Exporter maintenant</button>
        <button class="btn btn-secondary small-btn" onClick={() => { writeMeta({ snoozedUntil: Date.now() + SNOOZE_DAYS * 86_400_000 }, Date.now()); bump((n) => n + 1); }}>Plus tard</button>
      </div>
    </section>
  );
}
