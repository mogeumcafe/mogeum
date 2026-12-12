import { describe, expect, it } from 'vitest';
import { parseMapLink } from '../../src/domain/maplink';

describe('liens Plans et Google Maps', () => {
  it('Plans : nom et coordonnées', () => {
    expect(parseMapLink('https://maps.apple.com/?ll=48.8566,2.3522&q=Tanat%20Victoria')).toEqual({ name: 'Tanat Victoria', coord: [48.857, 2.352] });
    expect(parseMapLink('https://maps.apple.com/place?address=12%20Rue%20X,%20Paris&coordinate=48.86,2.35&name=Joon')).toEqual({ name: 'Joon', coord: [48.86, 2.35] });
  });
  it('Google Maps : place et @lat,lng', () => {
    expect(parseMapLink('https://www.google.com/maps/place/Buddy+Buddy/@48.8647,2.3490,17z/data=x')).toEqual({ name: 'Buddy Buddy', coord: [48.865, 2.349] });
  });
  it('liens courts, inconnus ou invalides : rien', () => {
    expect(parseMapLink('https://maps.app.goo.gl/abc123')).toBeNull();
    expect(parseMapLink('pas un lien')).toBeNull();
    expect(parseMapLink('https://example.com/maps/place/X')).toBeNull();
    expect(parseMapLink('https://maps.apple.com/?ll=999,999')).toBeNull();
  });
});
