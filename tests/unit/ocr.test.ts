import { describe, expect, it } from 'vitest';
import { parsePack } from '../../src/domain/ocr';

describe('lecture de paquet', () => {
  it('poids en g et kg, prix avec virgule', () => {
    expect(parsePack('ETHIOPIE GUJI\nTorréfié en France\n250 g\n14,90 €')).toEqual({ name: 'ETHIOPIE GUJI', weightG: 250, price: 14.9 });
    expect(parsePack('Café du matin 1 kg 32.50€').weightG).toBe(1000);
  });
  it('ne devine rien quand le texte est illisible', () => {
    expect(parsePack('@@ ## 12')).toEqual({});
    expect(parsePack('Lot 5 g').weightG).toBeUndefined();
  });
});
