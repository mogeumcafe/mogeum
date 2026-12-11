import type { Bean } from './types';

/** Conseil indicatif par type de thé (point de départ, à affiner). */
export function teaTip(type?: string): string {
  const t = (type ?? '').toLowerCase();
  if (t.includes('vert')) return 'Eau pas trop chaude : au-delà de 80 °C, le thé vert devient amer.';
  if (t.includes('blanc')) return 'Infusion douce et longue, eau autour de 85 °C.';
  if (t.includes('oolong')) return 'Les feuilles s’ouvrent à chaque infusion : garde-les pour la suite.';
  if (t.includes('noir')) return 'Eau bouillante ; au-delà de 4 min il devient astringent.';
  if (t.includes('pu')) return 'Rince les feuilles une première fois, puis infuse court.';
  if (t.includes('matcha')) return 'Fouette en M jusqu’à une fine mousse.';
  return 'Ajuste le temps selon ton goût.';
}

/** Temps de chaque infusion façon gongfu : court au départ, rallongé à chaque passage. */
export function gongfuTimes(baseS: number, count: number): number[] {
  const first = Math.max(10, Math.round(baseS / 6));
  return Array.from({ length: Math.max(1, count) }, (_, i) => first + i * Math.max(5, Math.round(first / 3)));
}

export const gongfuDose = (bean: Pick<Bean, 'doseG'>): number => Math.max(bean.doseG, 5);
export const waterMl = (doseG: number, ratio = 20): number => Math.round(doseG * ratio);
