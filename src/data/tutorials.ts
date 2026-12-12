/** Guides de geste : pas de chiffres inventés, seulement la technique courante expliquée en étapes. */
export type GestureKind = 'spiral' | 'center' | 'heart' | 'rosetta' | 'tulip' | 'pullHeart' | 'pullRosetta' | 'pullTulip';
export interface TutStep { text: string; gesture: GestureKind | 'base' }
export interface Tutorial { id: string; name: string; steps: TutStep[]; tip: string }

const BASE: TutStep[] = [
  { gesture: 'base', text: 'Texture un lait lisse et brillant, comme une peinture fraîche, sans grosses bulles. Tape le pichet sur le plan pour crever les bulles, puis fais-le tourner jusqu’au moment de verser.' },
  { gesture: 'base', text: 'Fais tourner l’espresso dans la tasse, puis incline-la. Verse de haut, au centre, en filet fin : le lait passe sous la crema et remplit la tasse.' }
];

export const ART: Tutorial[] = [
  { id: 'heart', name: 'Cœur', tip: 'Le blanc n’apparaît que quand le pichet est tout près de la surface : approche-toi sans arrêter de verser.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Quand la tasse est à moitié ou aux deux tiers pleine, remets-la progressivement à plat et rapproche le pichet de la surface. Le blanc commence à se former.' },
    { gesture: 'heart', text: 'Laisse le blanc grossir en place, sans bouger le pichet. Quand il est large, relève le pichet.' },
    { gesture: 'pullHeart', text: 'Termine par un trait : repasse le filet à travers le blanc, en t’éloignant de toi, pour pincer le cœur.' }
  ] },
  { id: 'rosetta', name: 'Rosetta', tip: 'Le balancement vient du poignet, pas du bras. Reste régulier : le motif suit le rythme.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Quand le blanc apparaît, pichet près de la surface, commence un balancement régulier de gauche à droite.' },
    { gesture: 'rosetta', text: 'Tout en balançant, recule lentement vers toi : les feuilles se forment l’une derrière l’autre.' },
    { gesture: 'pullRosetta', text: 'Relève le pichet et trace le trait final à travers le motif, dans l’axe, en t’éloignant de toi.' }
  ] },
  { id: 'tulip', name: 'Tulipe', tip: 'Chaque poussée fait un « pétale » : arrête de verser entre les deux pour qu’ils restent nets.', steps: [
    ...BASE,
    { gesture: 'center', text: 'Rapproche le pichet de la surface et verse un premier point de lait blanc, sans bouger.' },
    { gesture: 'tulip', text: 'Arrête, puis verse un deuxième point juste derrière, qui pousse le premier. Répète trois ou quatre fois : les points s’empilent.' },
    { gesture: 'pullTulip', text: 'Relève le pichet et trace un trait à travers l’empilement, en t’éloignant de toi, pour relier la tulipe.' }
  ] }
];

/** Guide du versement adapté à la recette : spirale (Hoffmann) ou au centre (4:6). */
export function pourGuide(gesture: 'spiral' | 'center'): Tutorial {
  if (gesture === 'spiral') return POUR_GESTURE;
  return { ...POUR_GESTURE, name: 'Versement au centre', steps: [POUR_GESTURE.steps[0], { gesture: 'center', text: 'Versements : verse au centre, d’un filet fin et régulier, sans toucher le bord du filtre. Attends l’heure du versement suivant.' }] };
}

export const POUR_GESTURE: Tutorial = {
  id: 'pour', name: 'Versement en spirale', tip: 'Garde le jet fin et bas. Évite de verser sur le bord du filtre : l’eau doit passer par le café.', steps: [
    { gesture: 'center', text: 'Premier versement (le bloom, dans la recette Hoffmann) : verse doucement au centre pour mouiller tout le café, puis attends le temps indiqué par la recette.' },
    { gesture: 'spiral', text: 'Versements : tourne en spirale du centre vers l’extérieur, sans atteindre le bord du filtre, d’un geste régulier.' }
  ]
};
