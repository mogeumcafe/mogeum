import { describe, expect, it } from 'vitest';
import { daysSince, shouldRemind } from '../../src/domain/backupReminder';

const D = 86_400_000;
describe('rappel de sauvegarde', () => {
  it('pas de rappel sans données ni repère', () => {
    expect(shouldRemind({ firstSeenAt: 0 }, 99 * D, 0)).toBe(false);
    expect(shouldRemind({}, 99 * D, 10)).toBe(false);
  });
  it('après 30 jours sans sauvegarde (ou depuis le premier usage)', () => {
    expect(shouldRemind({ lastBackupAt: 0 }, 29 * D, 5)).toBe(false);
    expect(shouldRemind({ lastBackupAt: 0 }, 30 * D, 5)).toBe(true);
    expect(shouldRemind({ firstSeenAt: 0 }, 31 * D, 5)).toBe(true);
  });
  it('« plus tard » repousse de 7 jours ; une sauvegarde remet à zéro', () => {
    expect(shouldRemind({ lastBackupAt: 0, snoozedUntil: 37 * D }, 36 * D, 5)).toBe(false);
    expect(shouldRemind({ lastBackupAt: 0, snoozedUntil: 37 * D }, 38 * D, 5)).toBe(true);
    expect(shouldRemind({ lastBackupAt: 40 * D }, 41 * D, 5)).toBe(false);
  });
  it('jours écoulés', () => { expect(daysSince(0, 12 * D)).toBe(12); expect(daysSince(undefined, 1)).toBeUndefined(); });
});
