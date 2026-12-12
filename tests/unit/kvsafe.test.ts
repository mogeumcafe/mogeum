import { describe, expect, it } from 'vitest';
import { safeColor, sanitizeKv } from '../../src/domain/kvsafe';
import { validateBackup } from '../../src/db/backup';

const base = { app: 'mogeum', version: 1, entries: [], beans: [], syrups: [], tasks: [], settings: [] };

describe('import d’une sauvegarde piégée', () => {
  it('l’accessoire SVG est re-nettoyé et le slot validé', () => {
    const r = sanitizeKv([{ key: 'lemurcustom', value: { markup: '<image href="x" onerror="alert(1)"/><circle r="2"/>', viewBox: '0 0 1 1', slot: 'head' } }]);
    expect(r[0].value).toBeNull();                                  // <image> refusé : tout le SVG est rejeté
    const ok = sanitizeKv([{ key: 'lemurcustom', value: { markup: '<circle r="2" onclick="x"/>', viewBox: '0 0 1 1', slot: 'head' } }]);
    expect(ok[0].value).toBeNull();                                 // gestionnaire d’événement : rejeté
    const good = sanitizeKv([{ key: 'lemurcustom', value: { markup: '<circle r="2"/>', viewBox: '0 0 4 4', slot: 'neck' } }]);
    expect(good[0].value).toEqual({ markup: '<circle r="2"/>', viewBox: '0 0 4 4', slot: 'neck' });
    expect(sanitizeKv([{ key: 'lemurcustom', value: { markup: '<circle r="2"/>', viewBox: '0 0 4 4', slot: 'evil' } }])[0].value).toBeNull();
  });
  it('clés inconnues ignorées, carte en ligne jamais activée par un fichier', () => {
    const r = sanitizeKv([{ key: '__proto__', value: 1 }, { key: 'autre', value: 2 }, { key: 'maponline', value: true }]);
    expect(r).toEqual([{ key: 'maponline', value: false }]);
  });
  it('identités : image en data URL seulement, couleur valide', () => {
    const r = sanitizeKv([{ key: 'identities', value: { a: { name: 'A', color: 'red);x', image: 'https://tracker/x.png' }, b: { name: 'B', color: '#FF0000', image: 'data:image/png;base64,AAAA' } } }]);
    const v = r[0].value as Record<string, { color: string; image?: string }>;
    expect(v.a.color).toBe('lat'); expect(v.a.image).toBeUndefined(); expect(v.b.image).toBe('data:image/png;base64,AAAA'); expect(v.b.color).toBe('#FF0000');
  });
  it('validateBackup applique ces règles aux sachets, sirops et réglages', () => {
    const r = validateBackup({ ...base, beans: [{ name: 'x', color: 'url(http://t/x)' }], syrups: [{ name: 'y', color: '#123456' }], settings: [{ key: 'main', accent: 'javascript:1' }], kv: [{ key: 'maponline', value: true }] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect((r.backup.beans[0] as { color: string }).color).toBe('#FF8A5C'); expect((r.backup.syrups[0] as { color: string }).color).toBe('#123456');
      expect((r.backup.settings[0] as { accent?: string }).accent).toBeUndefined(); expect(r.backup.kv).toEqual([{ key: 'maponline', value: false }]);
    }
  });
  it('couleurs', () => { expect(safeColor('#aBc123')).toBe('#aBc123'); expect(safeColor('red')).toBe('#FF8A5C'); });
});
