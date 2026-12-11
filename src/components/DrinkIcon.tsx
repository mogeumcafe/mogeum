import type { PickColor } from '../domain/contexts';

/** Tuile de boisson : squircle de la couleur de la famille + pictogramme (verre glacé ou tasse chaude). */
export function DrinkTile({ iced, color, size = 48 }: { iced: boolean; color: PickColor | string; size?: number }) {
  const bg = ['lat', 'esp', 'fil', 'ice', 'lil'].includes(color) ? `var(--${color})` : color;
  return (
    <span class="tile" style={`width:${size}px;height:${size}px;background:${bg}`}>
      <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 100 100" aria-hidden="true">
        {iced ? (
          <g><path d="M28 24h44l-5 62a5 5 0 0 1-5 5H38a5 5 0 0 1-5-5z" fill="rgba(255,255,255,.4)" stroke="#fff" stroke-width="4" /><path d="M31 52h38l-3 34a3 3 0 0 1-3 3H37a3 3 0 0 1-3-3z" fill="#fff" /><path d="M60 8l5 50" stroke="#fff" stroke-width="5" stroke-linecap="round" /></g>
        ) : (
          <g><path d="M22 38h48v22a22 22 0 0 1-22 22h-4a22 22 0 0 1-22-22z" fill="#fff" /><path d="M70 44h6a9 9 0 0 1 0 18h-8" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" /><path d="M36 28c-4-4 4-6 0-12M52 28c-4-4 4-6 0-12" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85" /></g>
        )}
      </svg>
    </span>
  );
}
