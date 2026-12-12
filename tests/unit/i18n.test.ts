import { describe, expect, it } from 'vitest';
import { translate } from '../../src/i18n/translate';

describe('traduction : gabarits à nombres', () => {
  it('retard, thé, semaine précédente, résumé de la semaine', () => {
    expect(translate('En retard de 2 jours')).toBe('2 days overdue');
    expect(translate('Thé · Oolong')).toBe('Tea · Oolong');
    expect(translate('· −5 par rapport à la semaine précédente')).toBe('· −5 vs the previous week');
    expect(translate('6 de tes 10 boissons cette semaine étaient des lattes.')).toBe('6 of your 10 drinks this week were lattes.');
    expect(translate('Aucune de tes 4 boissons maison ces 30 jours n’était un latte.')).toBe('None of your 4 home drinks in the last 30 days was a latte.');
    expect(translate('Dernière sauvegarde il y a 34 jours')).toBe('Last backup 34 days ago');
  });
  it('un texte inconnu reste tel quel (jamais de clé brute)', () => { expect(translate('Texte jamais vu')).toBe('Texte jamais vu'); });
});
