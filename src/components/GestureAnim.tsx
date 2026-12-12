import type { GestureKind } from '../data/tutorials';

/**
 * Vue de dessus d'une tasse, le barista en bas. Le motif grossit (étape « motif »), puis le trait final
 * se dessine en couleur crema par-dessus (étape « pull »). Sans mouvement si « mouvements réduits ».
 */
const HEART = 'M90 128 C60 108 52 84 66 70 C78 58 90 66 90 78 C90 66 102 58 114 70 C128 84 120 108 90 128 Z';
const TULIP = 'M90 126 C70 124 68 108 90 106 C112 108 110 124 90 126 Z M90 106 C72 104 70 90 90 88 C110 90 108 104 90 106 Z M90 88 C74 86 74 72 90 70 C106 72 106 86 90 88 Z';
const LEAVES = 'M90 118 C70 112 66 104 74 98 C80 94 90 100 90 104 M90 118 C110 112 114 104 106 98 C100 94 90 100 90 104 M90 96 C72 90 68 82 76 77 C82 73 90 79 90 83 M90 96 C108 90 112 82 104 77 C98 73 90 79 90 83 M90 76 C76 70 74 62 82 59 C86 57 90 61 90 64 M90 76 C104 70 106 62 98 59 C94 57 90 61 90 64';
const SPIRAL = 'M90 90 m0 -4 a4 4 0 1 1 -4 4 a10 10 0 1 1 10 10 a18 18 0 1 1 -18 -18 a28 28 0 1 1 28 28 a40 40 0 1 1 -40 -40';
const CREMA = '#8B5A3C';
// Le cœur se tire vers l'avant (en s'éloignant du barista) : sa pointe est donc en haut.
const FLIP = 'translate(0 180) scale(1 -1)';

const LABEL: Record<string, string> = { base: 'verser le lait', center: 'verser au centre', spiral: 'verser en spirale', heart: 'cœur', rosetta: 'rosetta', tulip: 'tulipe', pullHeart: 'trait du cœur', pullRosetta: 'trait de la rosetta', pullTulip: 'trait de la tulipe' };
const motifOf = (k: GestureKind) => (k === 'pullHeart' ? 'heart' : k === 'pullRosetta' ? 'rosetta' : k === 'pullTulip' ? 'tulip' : k);

export function GestureAnim({ kind, size = 180 }: { kind: GestureKind | 'base'; size?: number }) {
  const m = kind === 'base' ? 'base' : motifOf(kind);
  const pull = typeof kind === 'string' && kind.startsWith('pull');
  const grow = !pull;
  return (
    <svg class={`gesture g-${kind}`} viewBox="0 0 180 180" width={size} height={size} role="img" aria-label={`Geste : ${LABEL[kind] ?? kind}`}>
      <circle cx="90" cy="90" r="80" fill="var(--s2)" stroke="var(--ln)" stroke-width="4" />
      <circle cx="90" cy="90" r="68" fill={CREMA} opacity=".9" />
      <circle cx="90" cy="90" r="68" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="3" />
      {kind === 'base' && <path d="M90 40 L90 62" class="g-path" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" pathLength="1" />}
      {kind === 'center' && <circle cx="90" cy="90" r="8" fill="#fff" class="g-pulse" />}
      {kind === 'spiral' && <path d={SPIRAL} class="g-path" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" />}
      {m === 'heart' && <g transform={FLIP}><path d={HEART} class={grow ? 'g-grow' : ''} fill="rgba(255,255,255,.9)" /></g>}
      {m === 'tulip' && <g transform={FLIP}><path d={TULIP} class={grow ? 'g-grow' : ''} fill="rgba(255,255,255,.9)" /></g>}
      {m === 'rosetta' && <path d={LEAVES} class={grow ? 'g-path' : ''} fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" pathLength="1" />}
      {pull && <path d="M90 134 L90 52" class="g-path g-pull" fill="none" stroke={CREMA} stroke-width="4" stroke-linecap="round" pathLength="1" />}
    </svg>
  );
}
