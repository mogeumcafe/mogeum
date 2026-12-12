import type { Coord } from './map';

/** Fond de carte en ligne (OpenStreetMap), activé par l'utilisateur : la zone affichée est demandée au serveur de tuiles. */
export const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const T = 256;

/** Pixels « monde » à un zoom donné (projection Web Mercator). */
export function worldPx(lat: number, lng: number, z: number): { x: number; y: number } {
  const s = T * 2 ** z; const sin = Math.sin((Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI) / 180);
  return { x: ((lng + 180) / 360) * s, y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * s };
}

export interface TileView { z: number; w: number; h: number; ox: number; oy: number; tiles: { x: number; y: number; url: string; px: number; py: number }[]; pts: Record<string, { x: number; y: number }> }

/** Choisit le zoom le plus fort qui garde tous les points dans w×h (marge pad), puis liste les tuiles à afficher. */
export function tileView(points: Record<string, Coord>, w: number, h: number, pad = 34, maxZoom = 17): TileView | null {
  const names = Object.keys(points);
  if (!names.length) return null;
  let z = maxZoom;
  for (; z >= 2; z--) {
    const px = names.map((n) => worldPx(points[n][0], points[n][1], z));
    const sw = Math.max(...px.map((p) => p.x)) - Math.min(...px.map((p) => p.x));
    const sh = Math.max(...px.map((p) => p.y)) - Math.min(...px.map((p) => p.y));
    if (sw <= w - 2 * pad && sh <= h - 2 * pad) break;
  }
  const px = names.map((n) => worldPx(points[n][0], points[n][1], z));
  const cx = (Math.max(...px.map((p) => p.x)) + Math.min(...px.map((p) => p.x))) / 2;
  const cy = (Math.max(...px.map((p) => p.y)) + Math.min(...px.map((p) => p.y))) / 2;
  const ox = cx - w / 2, oy = cy - h / 2;
  return { z, w, h, ox, oy, tiles: tilesFor(z, ox, oy, w, h), pts: Object.fromEntries(names.map((nm, i) => [nm, { x: px[i].x - ox, y: px[i].y - oy }])) };
}

function tilesFor(z: number, ox: number, oy: number, w: number, h: number): TileView['tiles'] {
  const n = 2 ** z; const tiles: TileView['tiles'] = [];
  for (let ty = Math.floor(oy / T); ty <= Math.floor((oy + h) / T); ty++) for (let tx = Math.floor(ox / T); tx <= Math.floor((ox + w) / T); tx++) {
    if (ty < 0 || ty >= n) continue; const wx = ((tx % n) + n) % n;
    tiles.push({ x: wx, y: ty, url: TILE_URL(z, wx, ty), px: tx * T - ox, py: ty * T - oy });
  }
  return tiles;
}

/** Projection inverse : pixels « monde » à un zoom donné vers latitude et longitude (inverse exact de worldPx). */
export function worldToCoord(x: number, y: number, z: number): Coord {
  const s = T * 2 ** z;
  return [(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / s))) * 180) / Math.PI, (x / s) * 360 - 180];
}

/** Vue centrée sur une position (pour poser une épingle en touchant la carte). */
export function centerView(center: Coord, z: number, w: number, h: number): TileView {
  const c = worldPx(center[0], center[1], z);
  const ox = c.x - w / 2, oy = c.y - h / 2;
  return { z, w, h, ox, oy, tiles: tilesFor(z, ox, oy, w, h), pts: {} };
}

/** Un point (x, y) du cadre de la vue devient une position arrondie à 100 m. */
export function viewToCoord(v: Pick<TileView, 'z' | 'ox' | 'oy'>, x: number, y: number): Coord {
  const [lat, lng] = worldToCoord(v.ox + x, v.oy + y, v.z);
  const wrapped = ((((lng + 180) % 360) + 360) % 360) - 180;
  return [Math.round(lat * 1000) / 1000, Math.round(wrapped * 1000) / 1000];
}

/** Déplace le centre d'une vue de dx, dy pixels. */
export function panCenter(center: Coord, z: number, dx: number, dy: number): Coord {
  const c = worldPx(center[0], center[1], z);
  return worldToCoord(c.x + dx, c.y + dy, z);
}
