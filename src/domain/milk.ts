// Réglages de vapeur conseillés selon le lait. Points de départ indicatifs (CLAUDE.md §4.6).
export interface MilkInfo { name: string; tempC: number; texture: 1 | 2 | 3; level: 'Bas' | 'Moyen' | 'Haut'; note: string }

export const MILKS: MilkInfo[] = [
  { name: 'Entier', tempC: 60, texture: 2, level: 'Moyen', note: 'Mousse riche et stable : le lait de référence.' },
  { name: 'Demi-écrémé', tempC: 60, texture: 2, level: 'Moyen', note: 'Un peu moins gras, mousse plus légère.' },
  { name: 'Avoine barista', tempC: 58, texture: 2, level: 'Moyen', note: 'Se chauffe un peu moins ; prends la version barista pour la mousse.' },
  { name: 'Soja', tempC: 55, texture: 2, level: 'Bas', note: 'Tourne vite en cas de surchauffe : reste à 55 °C.' },
  { name: 'Amande', tempC: 55, texture: 1, level: 'Bas', note: 'Mousse fine et peu stable : texture douce.' },
  { name: 'Coco', tempC: 55, texture: 1, level: 'Bas', note: 'Se sépare facilement : chauffe doucement.' },
  { name: 'Sans lactose', tempC: 60, texture: 2, level: 'Moyen', note: 'Plus sucré, il chauffe vite : surveille la température.' }
];
export const NO_MILK = 'Sans lait';
export const milkInfo = (name: string) => MILKS.find((m) => m.name === name);
