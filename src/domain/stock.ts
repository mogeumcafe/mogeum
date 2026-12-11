import type { Bean, Syrup } from './types';

export type StockKind = 'cafe' | 'the' | 'sirop';

export const fmtEur = (n: number | undefined) => (n === undefined || !isFinite(n) ? '—' : `${n.toFixed(2).replace('.', ',')} €`);

export function beanFacts(b: Bean) {
  // Doses et prix par dose seulement si la dose et le poids sont connus (> 0), jamais Infinity ni NaN.
  const dosesLeft = b.doseG > 0 ? Math.floor(b.remainingG / b.doseG) : undefined;
  return {
    dosesLeft,
    pricePerKg: b.weightG > 0 ? b.price / (b.weightG / 1000) : undefined,
    pricePer100g: b.weightG > 0 ? (b.price / b.weightG) * 100 : undefined,
    pricePerDose: b.weightG > 0 && b.doseG > 0 ? b.price / (b.weightG / b.doseG) : undefined,
    ratio: b.weightG ? b.remainingG / b.weightG : 0
  };
}

export function syrupFacts(s: Syrup) {
  const dosesLeft = s.doseMl > 0 ? Math.floor(s.remainingMl / s.doseMl) : undefined;
  return { dosesLeft, pricePerDrink: s.volumeMl > 0 && s.doseMl > 0 ? s.price / (s.volumeMl / s.doseMl) : undefined, pricePer100ml: s.volumeMl > 0 ? (s.price / s.volumeMl) * 100 : undefined, ratio: s.volumeMl ? s.remainingMl / s.volumeMl : 0 };
}

/** Un sachet est « presque vide » à 2 doses ou moins ; un sirop à 6 doses ou moins. */
export const beanLow = (b: Bean) => b.doseG > 0 && b.remainingG <= b.doseG * 2;
export const syrupLow = (s: Syrup) => s.doseMl > 0 && s.remainingMl <= s.doseMl * 6;

/** Jours de repos depuis la torréfaction (si connue). */
export function restDays(roastedOn: string | undefined, now: number): number | undefined {
  if (!roastedOn) return undefined;
  // « AAAA-MM-JJ » lu comme une date locale (Date.parse le lirait en UTC et décalerait d'un jour)
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(roastedOn);
  const t = m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : Date.parse(roastedOn);
  const n = new Date(now); n.setHours(0, 0, 0, 0);
  return Number.isNaN(t) ? undefined : Math.max(0, Math.round((n.getTime() - t) / 86_400_000));
}

/** Redimensionne une photo (côté max 1200 px) en JPEG avant stockage : limite le poids dans IndexedDB. */
export async function shrinkPhoto(file: Blob, maxSide = 1200, quality = 0.82): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * k), h = Math.round(bmp.height * k);
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('photo'))), 'image/jpeg', quality));
}
