import { describe, expect, it } from 'vitest';
import { parseImport, TEMPLATES } from '../../src/domain/importer';

describe('import JSON', () => {
  it('chaque modèle fourni est valide', () => {
    for (const [k, t] of Object.entries(TEMPLATES)) { const r = parseImport(t.json); expect(r.ok, k).toBe(true); expect(r.ok && r.kind).toBe(k); }
  });
  it('adresses : filtre les entrées sans nom, tronque, ignore le reste', () => {
    const r = parseImport(JSON.stringify({ type: 'favplaces', items: [{ name: ' Tanat Victoria ', city: 'Paris' }, { name: '' }, 3] }));
    expect(r).toEqual({ ok: true, kind: 'favplaces', items: [{ name: 'Tanat Victoria', city: 'Paris' }] });
  });
  it('recettes : nettoyées (chrono négatif ignoré, étape vide retirée)', () => {
    const r = parseImport(JSON.stringify({ type: 'recipes', items: [{ name: 'X', steps: [{ text: 'a', timerS: -4 }, { text: '' }] }] }));
    expect(r.ok && r.kind === 'recipes' && r.items[0].steps).toEqual([{ text: 'a', withPrev: false, timerS: undefined }]);
  });
  it('reconnaît une sauvegarde complète et un profil de moulin', () => {
    expect(parseImport(JSON.stringify({ app: 'mogeum', entries: [] })).ok && 'backup').toBe('backup');
    const g = parseImport(JSON.stringify({ outil: 'moulin', modele: 'Z', reglages: { espresso: 9 } }));
    expect(g.ok && g.kind).toBe('gear');
  });
  it('erreurs claires', () => {
    expect(parseImport('pas du json')).toEqual({ ok: false, error: 'Fichier JSON illisible.' });
    expect(parseImport('{"type":"nope","items":[]}').ok).toBe(false);
    expect(parseImport('{"type":"wishlist","items":[{"name":"x","price":-1,"weightG":250}]}').ok).toBe(false);
    expect(parseImport('[]').ok).toBe(false);
  });
});
