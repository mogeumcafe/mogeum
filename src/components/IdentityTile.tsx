import { identities, idKey } from '../domain/identity';
import { DrinkTile } from './DrinkIcon';

/** Tuile d'une boisson : identité perso (photo, icône ou logo) si elle existe, sinon l'illustration de la famille. */
export function IdentityTile({ name, iced, color, size = 48 }: { name: string; iced: boolean; color: string; size?: number }) {
  const id = identities.value[idKey(name)];
  if (!id) return <DrinkTile iced={iced} color={color} size={size} />;
  const bg = ['lat', 'esp', 'fil', 'ice', 'lil'].includes(id.color) ? `var(--${id.color})` : id.color;
  if (id.mode === 'photo' && id.image) return <span class="tile" style={`width:${size}px;height:${size}px;background:center/cover url(${id.image})`} role="img" aria-label={name} />;
  if (id.mode === 'logo' && id.image) {
    return <span class="tile" style={`width:${size}px;height:${size}px;background:${id.mono ? bg : 'var(--s2)'}`}>
      <img src={id.image} alt={name} style={`width:70%;height:70%;object-fit:contain;${id.mono ? 'filter:brightness(0) invert(1)' : ''}`} /></span>;
  }
  return <span class="tile" style={`width:${size}px;height:${size}px;background:${bg};font-size:${size * 0.55}px`} role="img" aria-label={name}>{id.icon ?? '☕'}</span>;
}
