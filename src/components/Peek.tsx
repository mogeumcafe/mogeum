import { settings } from '../state';
import { LemurFace } from './Lemur';

const RANK = { sobre: 0, normal: 1, farceur: 2 } as const;

/** Lemur-nim guette par-dessus une carte. Petit (≤ 64 px), jamais sur un graphique ni pendant l'extraction (CLAUDE.md §2.6). */
export function Peek({ min = 'sobre', mood = 'ok', side = 'right' }: { min?: keyof typeof RANK; mood?: 'happy' | 'ok' | 'worry' | 'angry'; side?: 'left' | 'right' }) {
  if (RANK[settings.value.presence] < RANK[min]) return null;
  return <div class={`peek ${side}`} aria-hidden="false"><LemurFace mood={mood} size={56} /></div>;
}
