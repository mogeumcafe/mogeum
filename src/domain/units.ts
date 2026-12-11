export type TempUnit = 'c' | 'f';
/** Affiche une température stockée en °C dans l'unité choisie. */
export const fmtTemp = (c: number, u: TempUnit = 'c'): string => (u === 'f' ? `${Math.round((c * 9) / 5 + 32)} °F` : `${c} °C`);
