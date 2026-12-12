/** Carte schématique hors ligne : pas de tuiles, rien n'est envoyé. Les positions sont arrondies (≈ 100 m). */
export type Coord = [number, number];
export const roundCoord = (lat: number, lng: number): Coord => [Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000];

/** Projette des positions dans un cadre w×h avec marge ; un seul point est centré. */
export function project(points: Record<string, Coord>, w: number, h: number, pad = 28): Record<string, { x: number; y: number }> {
  const names = Object.keys(points);
  if (!names.length) return {};
  const lats = names.map((n) => points[n][0]), lngs = names.map((n) => points[n][1]);
  const [minLat, maxLat, minLng, maxLng] = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];
  const spanLat = maxLat - minLat, spanLng = maxLng - minLng;
  // À latitude moyenne, 1° de longitude est plus court : on corrige pour ne pas déformer.
  const k = Math.cos(((minLat + maxLat) / 2) * Math.PI / 180);
  const sx = spanLng * k, sy = spanLat;
  const scale = Math.max(sx, sy) === 0 ? 0 : Math.min((w - 2 * pad) / (sx || 1e-9), (h - 2 * pad) / (sy || 1e-9));
  const ox = (w - sx * scale) / 2, oy = (h - sy * scale) / 2;
  return Object.fromEntries(names.map((n) => [n, { x: ox + (points[n][1] - minLng) * k * scale, y: oy + (maxLat - points[n][0]) * scale }]));
}
