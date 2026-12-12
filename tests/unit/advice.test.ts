import { describe, expect, it } from 'vitest';
import { buildPrompt, dialIn } from '../../src/domain/advice';

describe('dial-in local', () => {
  it('acide → plus fin, un seul paramètre', () => {
    expect(dialIn({ cat: 'espresso', timeS: 18, taste: ['acide'] })?.change).toMatch(/plus fine/);
  });
  it('amer → plus gros', () => { expect(dialIn({ cat: 'espresso', taste: ['amer'] })?.change).toMatch(/plus grosse/); });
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
