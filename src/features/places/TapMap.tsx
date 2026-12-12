import { useState } from 'preact/hooks';
import type { Coord } from '../../domain/map';
import { centerView, panCenter, viewToCoord, worldPx } from '../../domain/tiles';

const W = 330, H = 220;

/** Carte OpenStreetMap à toucher pour poser une épingle (réservée au fond de carte en ligne activé). Les flèches déplacent la vue. */
export function TapMap({ center, picked, onPick }: { center: Coord; picked?: Coord; onPick: (c: Coord) => void }) {
  const [c, setC] = useState<Coord>(picked ?? center);
  const [z, setZ] = useState(picked ? 15 : 13);
  const v = centerView(c, z, W, H);
  const pin = picked ? worldPx(picked[0], picked[1], z) : null;
  const tap = (e: MouseEvent) => {
    const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
    onPick(viewToCoord(v, ((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H));
  };
  const step = (dx: number, dy: number) => setC(panCenter(c, z, dx, dy));
  return (
    <div class="tapmap">
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="button" aria-label="Carte : touche pour poser l’épingle" onClick={tap}>
        <clipPath id="tapclip"><rect width={W} height={H} rx="18" /></clipPath>
        <rect width={W} height={H} rx="18" fill="var(--s2)" />
        <g clip-path="url(#tapclip)">{v.tiles.map((t) => <image href={t.url} x={t.px} y={t.py} width="256" height="256" />)}</g>
        {pin && <circle cx={pin.x - v.ox} cy={pin.y - v.oy} r="9" fill="var(--lat)" stroke="var(--s)" stroke-width="3" />}
      </svg>
      <div class="tapmap-ctl">
        <button class="btn btn-secondary small-btn" aria-label="Aller à gauche" onClick={() => step(-80, 0)}>‹</button>
        <button class="btn btn-secondary small-btn" aria-label="Aller en haut" onClick={() => step(0, -60)}>˄</button>
        <button class="btn btn-secondary small-btn" aria-label="Aller en bas" onClick={() => step(0, 60)}>˅</button>
        <button class="btn btn-secondary small-btn" aria-label="Aller à droite" onClick={() => step(80, 0)}>›</button>
        <button class="btn btn-secondary small-btn" aria-label="Zoom arrière" disabled={z <= 4} onClick={() => setZ(z - 1)}>−</button>
        <button class="btn btn-secondary small-btn" aria-label="Zoom avant" disabled={z >= 18} onClick={() => setZ(z + 1)}>+</button>
      </div>
      <div class="muted tiny">Touche la carte pour poser l’épingle. © les contributeurs d’OpenStreetMap ; la zone affichée est demandée au serveur de cartes.</div>
    </div>
  );
}
