import { describe, expect, it } from 'vitest';
import { buildPrompt, dialIn } from '../../src/domain/advice';

describe('dial-in local', () => {
  it('acide → plus fin, un seul paramètre', () => {
    expect(dialIn({ cat: 'espresso', timeS: 18, taste: ['acide'] })?.change).toMatch(/plus fine/);
  });
  it('amer → plus gros', () => { expect(dialIn({ cat: 'espresso', taste: ['amer'] })?.change).toMatch(/plus grosse/); });
  it('acide mais déjà long (> 32 s) : pas d’affinage, on cherche un canal', () => {
    expect(dialIn({ cat: 'espresso', timeS: 40, taste: ['acide'] })?.change).toMatch(/Ne change pas la mouture/);
  });
  it('amer mais très court : pas de mouture plus grosse', () => {
    expect(dialIn({ cat: 'espresso', timeS: 15, taste: ['amer'] })?.change).toMatch(/distribution/);
  });
  it('panier pressurisé : pas de conseil de mouture', () => {
    expect(dialIn({ cat: 'espresso', timeS: 18, taste: ['acide'], basket: 'dp' })?.change).toMatch(/pressurisé/);
    expect(dialIn({ cat: 'espresso', timeS: 18, taste: ['acide'], basket: 'dn' })?.change).toMatch(/plus fine/);
  });
  it('aqueux : le ratio avant la mouture', () => {
    expect(dialIn({ cat: 'espresso', timeS: 27, taste: ['aqueux'] })?.change).toMatch(/sortie/);
  });
  it('équilibré → ne change rien ; sans données → rien', () => {
    expect(dialIn({ cat: 'espresso', taste: ['équilibré'] })?.change).toMatch(/rien/);
    expect(dialIn({ cat: 'espresso' })).toBeNull();
    expect(dialIn({ cat: 'filtre', taste: ['acide'] })).toBeNull();
  });
  it('le prompt reprend les valeurs réelles', () => {
    const p = buildPrompt({ at: 1, drink: 'Espresso', cat: 'espresso', where: 'home', doseG: 18, yieldG: 36, timeS: 22, taste: ['acide'] });
    expect(p).toContain('18 g'); expect(p).toContain('22 s'); expect(p).toContain('acide');
  });
});
