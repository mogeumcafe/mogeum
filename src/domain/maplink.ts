import type { Coord } from './map';
import { roundCoord } from './map';

export interface MapLink { name?: string; coord?: Coord }

const dec = (s: string) => { try { return decodeURIComponent(s); } catch { return s; } };
const num = (s: string | null | undefined) => { const n = parseFloat((s ?? '').replace(',', '.')); return Number.isFinite(n) ? n : undefined; };
const valid = (lat?: number, lng?: number): Coord | undefined => lat !== undefined && lng !== undefined && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? roundCoord(lat, lng) : undefined;
const pair = (s: string | null): Coord | undefined => { const m = s?.match(/(-?\d+(?:[.,]\d+)?)\s*,\s*(-?\d+(?:[.,]\d+)?)/); return m ? valid(num(m[1]), num(m[2])) : undefined; };

/** Lit un lien Plans (maps.apple.com) ou Google Maps collé par l'utilisateur. Les liens courts ne sont pas résolus (réseau). */
export function parseMapLink(text: string): MapLink | null {
  let u: URL;
  try { u = new URL(text.trim()); } catch { return null; }
  const host = u.hostname.replace(/^www\./, '');
  if (host === 'maps.apple.com') {
    const q = u.searchParams;
    const name = q.get('name') ?? q.get('q') ?? undefined;
    const coord = pair(q.get('ll')) ?? pair(q.get('coordinate')) ?? pair(q.get('sll'));
    const firstLine = (q.get('address') ?? '').split(',')[0].trim();
    const n = (name && !pair(name) ? name : undefined) ?? (firstLine || undefined);
    return n || coord ? { name: n, coord } : null;
  }
  if (host === 'google.com' || host.endsWith('.google.com') || host === 'google.fr' || host.endsWith('.google.fr')) {
    if (!u.pathname.startsWith('/maps')) return null;
    const place = u.pathname.match(/\/maps\/place\/([^/]+)/);
    const name = place ? dec(place[1].replace(/\+/g, ' ')) : (u.searchParams.get('query') && !pair(u.searchParams.get('query')) ? u.searchParams.get('query')! : undefined);
    const at = u.pathname.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    const coord = at ? valid(num(at[1]), num(at[2])) : pair(u.searchParams.get('q')) ?? pair(u.searchParams.get('query'));
    return name || coord ? { name, coord } : null;
  }
  return null;
}
