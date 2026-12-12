import { describe, expect, it } from 'vitest';
import { addFav, placeSuggestions, removeFav } from '../../src/domain/favplaces';

describe('adresses préférées', () => {
  it('ajoute sans doublon (casse ignorée) et retire', () => {
    let l = addFav([], 'Tanat', 'Paris'); l = addFav(l, ' tanat '); l = addFav(l, '');
    expect(l).toEqual([{ name: 'Tanat', city: 'Paris' }]);
    expect(removeFav(l, 'Tanat')).toEqual([]);
  });
  it('favoris d’abord dans les suggestions', () => {
    expect(placeSuggestions([{ name: 'Joon' }], ['Café X', 'joon'])).toEqual(['Joon', 'Café X']);
  });
});
