/** Guides de geste : pas de chiffres inventés, seulement la technique courante expliquée en étapes. */
export type GestureKind = 'spiral' | 'center' | 'heart' | 'rosetta' | 'tulip';
export interface TutStep { text: string; gesture: GestureKind | 'base' }
export interface Tutorial { id: string; name: string; steps: TutStep[]; tip: string }

const BASE: TutStep[] = [
  { gesture: 'base', text: 'Texture un lait lisse et brillant, sans grosses bulles. Fais tourner le pichet pour qu’il reste homogène.' },
  { gesture: 'base', text: 'Incline la tasse. Verse de haut, au centre, en filet fin : le lait passe sous la crema et remplit la tasse.' }
];

export const ART: Tutorial[] = [
  { id: 'heart', name: 'Cœur', tip: 'Le blanc n’apparaît que quand le pichet est tout près de la surface : approche-toi sans arrêter de verser.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Quand la tasse est à moitié pleine, rapproche le pichet de la surface et remets la tasse à plat. Le blanc commence à se former.' },
    { gesture: 'heart', text: 'Laisse le blanc grossir en place, avec un léger balancement. Quand il est large, relève le pichet.' },
    { gesture: 'heart', text: 'Termine par un trait : repasse le filet à travers le blanc, en t’éloignant de toi, pour pincer le cœur.' }
  ] },
  { id: 'rosetta', name: 'Rosetta', tip: 'Le balancement vient du poignet, pas du bras. Reste régulier : le motif suit le rythme.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Quand le blanc apparaît, pichet près de la surface, commence un balancement régulier de gauche à droite.' },
    { gesture: 'rosetta', text: 'Tout en balançant, recule lentement vers toi (côté anse) : les feuilles se forment l’une derrière l’autre.' },
    { gesture: 'rosetta', text: 'Relève le pichet et trace le trait final à travers le motif, dans l’axe, en t’éloignant de toi.' }
  ] },
  { id: 'tulip', name: 'Tulipe', tip: 'Chaque poussée fait un « pétale » : arrête de verser entre les deux pour qu’ils restent nets.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Rapproche le pichet de la surface et verse un premier point de lait blanc, sans bouger.' },
    { gesture: 'tulip', text: 'Arrête, puis verse un deuxième point juste derrière, qui pousse le premier. Répète : les points s’empilent.' },
    { gesture: 'tulip', text: 'Relève le pichet et trace un trait à travers l’empilement, en t’éloignant de toi, pour relier la tulipe.' }
  ] }
];

export const POUR_GESTURE: Tutorial = {
  id: 'pour', name: 'Versement en spirale', tip: 'Garde le jet fin et bas. Évite de verser sur le bord du filtre : l’eau doit passer par le café.', steps: [
    { gesture: 'center', text: 'Bloom : verse doucement au centre pour mouiller tout le café, puis attends.' },
    { gesture: 'spiral', text: 'Versements : tourne en spirale du centre vers l’extérieur, puis reviens vers le centre, d’un geste régulier.' }
  ]
};
