import { describe, expect, it } from 'vitest';
import { sanitizeSvg } from '../../src/domain/svgsafe';

describe('SVG importé', () => {
  it('garde les formes et le viewBox', () => {
    const r = sanitizeSvg('<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 40"><g fill="#f00"><circle cx="10" cy="10" r="5"/><path d="M0 0L5 5"/></g></svg>');
    expect(r).toEqual({ ok: true, viewBox: '0 0 50 40', markup: '<g fill="#f00"><circle cx="10" cy="10" r="5"/><path d="M0 0L5 5"/></g>' });
  });
  it('refuse script, image et gestionnaires d’événements', () => {
    expect(sanitizeSvg('<svg><script>alert(1)</script><circle r="1"/></svg>').ok).toBe(false);
    expect(sanitizeSvg('<svg><image href="http://x/y.png"/><circle r="1"/></svg>').ok).toBe(false);
    expect(sanitizeSvg('<svg><circle r="1" onclick="alert(1)"/></svg>').ok).toBe(false);
  });
  it('retire les valeurs dangereuses sans casser la forme', () => {
    const r = sanitizeSvg('<svg viewBox="0 0 10 10"><rect width="5" height="5" fill="url(#x)" stroke="javascript:1" style="x"/></svg>');
    expect(r).toEqual({ ok: true, viewBox: '0 0 10 10', markup: '<rect width="5" height="5"/>' });
  });
  it('une entrée hostile ne gèle pas l’analyse (backtracking)', () => {
    const t0 = Date.now(); sanitizeSvg('<svg>' + '<g a '.repeat(30_000)); expect(Date.now() - t0).toBeLessThan(1000);
  });
  it('rejette un fichier qui n’est pas un SVG, vide de formes ou trop lourd', () => {
    expect(sanitizeSvg('hello').ok).toBe(false);
    expect(sanitizeSvg('<svg viewBox="0 0 1 1"></svg>').ok).toBe(false);
    expect(sanitizeSvg('<svg>' + 'a'.repeat(210_000) + '</svg>').ok).toBe(false);
  });
});
