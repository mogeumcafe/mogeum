/** Guides de geste : pas de chiffres inventés, seulement la technique courante en étapes et des repères qualitatifs. */
export type GestureKind = 'swirl' | 'cup' | 'base' | 'white' | 'spiral' | 'center' | 'heart' | 'rosetta' | 'tulip' | 'pullHeart' | 'pullRosetta' | 'pullTulip';
/** Position qualitative d'un repère sur sa jauge (0 à 100) et son libellé ; `null` quand il ne s'applique pas encore. */
export type Gauge = [number | null, string];
export interface TutStep {
  text: string; gesture: GestureKind; title?: string;
  /** « Tu sais que c'est bon quand… » et « Si… alors… ». */
  good?: string; ifx?: string;
  /** Légendes des vues de dessus et de côté. */
  top?: string; side?: string;
  /** Hauteur du pichet, débit, mouvement, tasse. */
  gauges?: [Gauge, Gauge, Gauge, Gauge];
}
export interface Tutorial { id: string; name: string; steps: TutStep[]; tip: string }

export const GAUGE_NAMES: { n: string; a: string; b: string }[] = [
  { n: 'Hauteur du pichet', a: 'haut', b: 'au ras' }, { n: 'Débit', a: 'fin', b: 'large' }, { n: 'Mouvement', a: 'immobile', b: 'recul' }, { n: 'Tasse', a: 'inclinée', b: 'à plat' }
];

const BASE: TutStep[] = [
  { gesture: 'swirl', title: 'Texturer le lait',
    text: 'Place la buse juste sous la surface quelques secondes : le lait prend un peu d’air. Plonge ensuite la buse pour faire tourner le lait en tourbillon. Tape le pichet sur le plan pour crever les bulles, puis fais-le tourner jusqu’au moment de verser.',
    good: 'le lait est lisse et brillant comme une peinture fraîche, sans mousse sèche ni grosses bulles.', ifx: 'tu vois de grosses bulles : tape le pichet sur le plan pour les crever, puis fais-le tourner.',
    top: 'Le lait tourne dans le pichet', side: 'Buse sous la surface, puis plus profond · tasse vide', gauges: [[null, 'Pas encore'], [null, 'Pas encore'], [null, 'Tourbillon'], [null, 'Posée, vide']] },
  { gesture: 'cup', title: 'Préparer la tasse',
    text: 'Fais tourner l’espresso dans la tasse, puis incline-la. Le pichet reste posé tout près.',
    good: 'la crema est répartie sur les parois de la tasse.', ifx: 'la crema reste au centre : fais tourner l’espresso un peu plus avant d’incliner.',
    top: 'L’espresso tourne, la crema monte', side: 'La tasse s’incline vers le pichet', gauges: [[null, 'Pichet posé'], [null, 'Pas encore'], [0, 'Immobile'], [0, 'Inclinée']] },
  { gesture: 'base', title: 'La base',
    text: 'Verse de haut, au centre, en filet fin : le lait passe sous la crema et remplit la tasse. Continue jusqu’à ce qu’elle soit à moitié ou aux deux tiers pleine, puis passe à la suite sans couper le filet.',
    good: 'la crema reste brune et épaisse en surface, et la tasse chauffe.', ifx: 'du blanc apparaît déjà : tu es trop près, remonte le pichet.',
    top: 'Reste au centre, rien ne bouge', side: 'Pichet haut, filet fin, la tasse se remplit', gauges: [[5, 'Haut'], [12, 'Filet fin'], [0, 'Immobile'], [0, 'Inclinée']] },
  { gesture: 'white', title: 'Le blanc apparaît',
    text: 'Remets la tasse à plat petit à petit et rapproche le pichet de la surface, sans arrêter de verser. Le filet s’élargit un peu et le blanc commence à se former.',
    good: 'un disque blanc se forme au point de chute.', ifx: 'rien ne se forme : rapproche encore le pichet de la surface.',
    top: 'Le disque blanc grossit', side: 'La tasse passe à plat, le pichet descend', gauges: [[95, 'Au ras'], [55, 'Un peu plus large'], [0, 'Immobile'], [100, 'Passe à plat']] }
];

const PULL: Pick<TutStep, 'good' | 'ifx' | 'side' | 'gauges'> = {
  good: 'un trait droit dans l’axe, et le motif se referme.', ifx: 'le trait bave : relève un peu plus le pichet et verse plus fin.',
  side: 'Pichet relevé, la tasse est pleine', gauges: [[55, 'Relevé'], [12, 'Filet fin'], [20, 'Un trait droit'], [100, 'À plat, pleine']]
};

export const ART: Tutorial[] = [
  { id: 'heart', name: 'Cœur', tip: 'Un seul bloc de blanc, large avant de relever le pichet : il n’apparaît que près de la surface.', steps: [
    ...BASE,
    { gesture: 'heart', title: 'Le motif, cœur', text: 'Ne bouge pas : laisse le blanc grossir en place, sans bouger le pichet. Quand il est large, relève le pichet.',
      good: 'les contours du blanc sont nets et il s’élargit en cœur.', ifx: 'ça bave : verse plus lentement.', top: 'Ne bouge pas, le blanc grossit', side: 'Le pichet reste au ras, puis se relève',
      gauges: [[95, 'Au ras, relevé à la fin'], [85, 'Large'], [0, 'Immobile'], [100, 'À plat']] },
    { gesture: 'pullHeart', title: 'Tirer le trait', text: 'Termine par un trait : relève le pichet et repasse le filet à travers le blanc, en t’éloignant de toi, pour pincer le cœur.', top: 'Trait de bas en haut à travers le cœur', ...PULL }
  ] },
  { id: 'rosetta', name: 'Rosetta', tip: 'Le poignet balance, le bras reste calme, et tu recules lentement : le motif suit le rythme.', steps: [
    ...BASE,
    { gesture: 'rosetta', title: 'Le motif, rosetta', text: 'Balance régulièrement de gauche à droite avec le poignet, pas le bras, tout en reculant lentement vers toi. Les feuilles se forment l’une derrière l’autre.',
      good: 'les feuilles ont des contours nets, l’une derrière l’autre.', ifx: 'ça bave : verse plus lentement.', top: 'Zigzag qui recule, feuille après feuille', side: 'Le pichet reste au ras, le poignet balance et il recule',
      gauges: [[95, 'Au ras'], [65, 'Régulier'], [78, 'Balancement et recul'], [100, 'À plat']] },
    { gesture: 'pullRosetta', title: 'Tirer le trait', text: 'Relève le pichet et trace le trait final à travers les feuilles, dans l’axe, en t’éloignant de toi.', top: 'Trait de bas en haut à travers les feuilles', ...PULL }
  ] },
  { id: 'tulip', name: 'Tulipe', tip: 'Marque un vrai arrêt entre deux poussées : chaque poussée fait un pétale qui reste net.', steps: [
    ...BASE,
    { gesture: 'tulip', title: 'Le motif, tulipe', text: 'Une poussée de lait blanc, stop. Puis une seconde juste derrière, qui pousse la première. Recommence trois ou quatre fois : les points s’empilent.',
      good: 'chaque couche de blanc a un contour net.', ifx: 'ça bave : verse plus lentement.', top: 'Poussées qui s’empilent', side: 'Le filet s’arrête entre chaque poussée',
      gauges: [[95, 'Au ras'], [75, 'Poussées'], [28, 'Poussée, stop'], [100, 'À plat']] },
    { gesture: 'pullTulip', title: 'Tirer le trait', text: 'Relève le pichet et trace un trait à travers l’empilement, en t’éloignant de toi, pour relier la tulipe.', top: 'Trait de bas en haut à travers la tulipe', ...PULL }
  ] }
];

/** Guide du versement adapté à la recette : spirale (Hoffmann) ou au centre (4:6). */
export function pourGuide(gesture: 'spiral' | 'center'): Tutorial {
  if (gesture === 'spiral') return POUR_GESTURE;
  return { ...POUR_GESTURE, id: 'pour-center', name: 'Versement au centre', steps: [POUR_GESTURE.steps[0], { gesture: 'center', text: 'Versements : verse au centre, d’un filet fin et régulier, sans toucher le bord du filtre. Attends l’heure du versement suivant.', top: 'Le filet reste au centre' }] };
}

export const POUR_GESTURE: Tutorial = {
  id: 'pour', name: 'Versement en spirale', tip: 'Garde le jet fin et bas. Évite de verser sur le bord du filtre : l’eau doit passer par le café.', steps: [
    { gesture: 'center', text: 'Premier versement (le bloom, dans la recette Hoffmann) : verse doucement au centre pour mouiller tout le café, puis attends le temps indiqué par la recette.', top: 'Le café se mouille depuis le centre' },
    { gesture: 'spiral', text: 'Versements : tourne en spirale du centre vers l’extérieur, sans atteindre le bord du filtre, d’un geste régulier.', top: 'Spirale du centre vers l’extérieur' }
  ]
};

/** Feuilles de la rosetta : un chemin par feuille, dessiné l'un après l'autre (de loin vers soi, retournée par FLIP). */
export const ROSETTA_PATHS: string[] = [
  'M90 118 C70 112 66 104 74 98 C80 94 90 100 90 104', 'M90 118 C110 112 114 104 106 98 C100 94 90 100 90 104',
  'M90 96 C72 90 68 82 76 77 C82 73 90 79 90 83', 'M90 96 C108 90 112 82 104 77 C98 73 90 79 90 83',
  'M90 76 C76 70 74 62 82 59 C86 57 90 61 90 64', 'M90 76 C104 70 106 62 98 59 C94 57 90 61 90 64'
];
