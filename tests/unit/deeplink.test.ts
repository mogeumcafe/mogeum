import { describe, expect, it } from 'vitest';
import { parseDeepLink, SHORTCUTS } from '../../src/domain/deeplink';

describe('liens directs', () => {
  it('noter : lieu, prix, pâtisserie', () => {
    expect(parseDeepLink('#noter?lieu=Tanat%20Victoria&prix=4,5')).toEqual({ kind: 'noter', place: 'Tanat Victoria', price: '4,5', pastry: undefined });
  });
  it('sachet : nom, prix, poids nettoyés', () => {
    expect(parseDeepLink('#sachet?nom=Kenya%20AA&prix=15€&poids=250g')).toEqual({ kind: 'sachet', name: 'Kenya AA', price: '15', weight: '250' });
  });
  it('minuteur : durée valide seulement', () => {
    expect(parseDeepLink('#minuteur?nom=Cold%20brew&h=14')).toEqual({ kind: 'minuteur', name: 'Cold brew', hours: 14 });
    expect(parseDeepLink('#minuteur?h=0')).toBeNull(); expect(parseDeepLink('#minuteur?h=999')).toBeNull(); expect(parseDeepLink('#minuteur')).toBeNull();
  });
  it('inconnu ou vide : rien, et les balises sont retirées', () => {
    expect(parseDeepLink('#today')).toBeNull();
    expect((parseDeepLink('#noter?lieu=<b>X</b>') as { place: string }).place).toBe('bX/b');
  });
  it('adresse : nom obligatoire, position arrondie', () => {
    expect(parseDeepLink('#adresse?nom=Joon&ville=Paris&lat=48.8651&lng=2.3492')).toEqual({ kind: 'adresse', name: 'Joon', city: 'Paris', coord: [48.865, 2.349] });
    expect(parseDeepLink('#adresse?lat=1&lng=2')).toBeNull();
    expect((parseDeepLink('#adresse?nom=X&lat=999&lng=2') as { coord?: unknown }).coord).toBeUndefined();
  });
  it('chaque raccourci du catalogue est un lien valide', () => {
    for (const s of SHORTCUTS) expect(parseDeepLink(s.path), s.id).not.toBeNull();
  });
});
