/** Lecture du texte d'un paquet (OCR local) : on propose des champs, l'utilisateur corrige. Jamais de valeur inventée. */
export interface PackGuess { name?: string; price?: number; weightG?: number }

const num = (s: string) => parseFloat(s.replace(',', '.'));

export function parsePack(text: string): PackGuess {
  const t = text.replace(/ /g, ' ');
  const out: PackGuess = {};
  const w = t.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gr)\b/i);
  if (w) { const v = num(w[1]); const g = /kg/i.test(w[2]) ? v * 1000 : v; if (g >= 50 && g <= 5000) out.weightG = Math.round(g); }
  const p = t.match(/(\d+[.,]\d{1,2})\s*(?:€|eur)/i) ?? t.match(/(?:€|eur)\s*(\d+[.,]\d{1,2})/i);
  if (p) { const v = num(p[1]); if (v > 0 && v < 200) out.price = v; }
  const line = t.split('\n').map((l) => l.replace(/[^\p{L}\p{N}' -]/gu, '').trim()).find((l) => l.length >= 4 && /\p{L}{3}/u.test(l) && !/^\d+\s*(g|kg)$/i.test(l));
  if (line) out.name = line.slice(0, 40);
  return out;
}
