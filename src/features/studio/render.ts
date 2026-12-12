import type { Entry } from '../../domain/types';

export type Fmt = 'portrait' | 'carre' | 'story';
export type Style = 'photo' | 'signature' | 'tags';
export type Corner = 'tl' | 'tr' | 'bl' | 'br';
export const SIZES: Record<Fmt, [number, number]> = { portrait: [1080, 1350], carre: [1080, 1080], story: [1080, 1920] };

/** Cadrage d'une photo dans la carte : zoom ≥ 1 et décalage −1…1 (la photo ne laisse jamais de vide). */
export function photoRect(pw: number, ph: number, W: number, H: number, zoom = 1, ox = 0, oy = 0) {
  const z = Math.max(1, Math.min(3, zoom));
  const s = Math.max(W / pw, H / ph) * z; const w = pw * s, h = ph * s;
  const mx = (w - W) / 2, my = (h - H) / 2;
  const cl = (v: number) => Math.max(-1, Math.min(1, v));
  return { x: -mx + cl(ox) * mx, y: -my + cl(oy) * my, w, h };
}

export interface CardOpts {
  entry: Entry; fmt: Fmt; style: Style; bg: [string, string]; photo?: CanvasImageSource & { width: number; height: number }; zoom?: number; offX?: number; offY?: number;
  lemur?: { img: CanvasImageSource; corner: Corner } | null; logo?: { img: CanvasImageSource; corner: Corner } | null; dark?: boolean;
}

const rr = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

/** Lignes de faits (uniquement des valeurs réellement saisies). */
export function cardFacts(e: Entry): string[] {
  const t: string[] = [];
  if (e.doseG != null && e.yieldG != null) t.push(`${e.doseG} g → ${e.yieldG} g`);
  if (e.timeS != null) t.push(`${e.timeS} s`);
  if (e.milkType) t.push(e.milkType);
  if (e.pastry) t.push(`+ ${e.pastry.toLowerCase()}`);
  t.push(e.where === 'home' ? 'Maison' : e.place ?? 'Extérieur');
  return t;
}

export function drawCard(canvas: HTMLCanvasElement, o: CardOpts) {
  const [W, H] = SIZES[o.fmt];
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, o.bg[0]); g.addColorStop(1, o.bg[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (o.photo) { const p = photoRect(o.photo.width, o.photo.height, W, H, o.zoom, o.offX, o.offY); c.drawImage(o.photo, p.x, p.y, p.w, p.h); }
  const e = o.entry;
  const when = new Date(e.at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const pad = 56;
  const fg = o.photo ? '#FFFFFF' : '#1C1A24';
  if (o.style === 'signature') {
    const sh = c.createLinearGradient(0, H * 0.62, 0, H); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)');
    if (o.photo) { c.fillStyle = sh; c.fillRect(0, H * 0.62, W, H * 0.38); }
    c.fillStyle = fg; c.textBaseline = 'alphabetic';
    c.font = '96px Jua, sans-serif'; c.fillText(e.drink, pad, H - pad - 56);
    c.font = '600 34px Inter, sans-serif'; c.globalAlpha = 0.85; c.fillText(when, pad, H - pad); c.globalAlpha = 1;
  } else if (o.style === 'tags') {
    const tags = [e.drink, ...cardFacts(e)];
    c.font = '600 38px Inter, sans-serif'; c.textBaseline = 'middle';
    let y = H - pad - 80;
    for (let i = tags.length - 1; i >= 0; i--) {
      const w = c.measureText(tags[i]).width + 56;
      rr(c, pad, y, w, 76, 28); c.fillStyle = o.photo ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.6)'; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = fg; c.fillText(tags[i], pad + 28, y + 40);
      y -= 92;
    }
  }
  const place = (m: { img: CanvasImageSource; corner: Corner }, size: number, ratio: number) => {
    const w = size, h = size * ratio;
    const x = m.corner[1] === 'l' ? pad : W - pad - w; const y = m.corner[0] === 't' ? pad : H - pad - h;
    c.drawImage(m.img, x, y, w, h);
  };
  if (o.logo) place(o.logo, 150, 150 / 160);
  if (o.lemur) place(o.lemur, 230, 142 / 150);
}

/** Transforme un <svg> du DOM en image utilisable dans le canvas. */
export async function svgToImage(svg: SVGSVGElement, color = '#1C1A24'): Promise<HTMLImageElement> {
  const s = svg.cloneNode(true) as SVGSVGElement;
  s.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const w = svg.viewBox.baseVal.width || 160, h = svg.viewBox.baseVal.height || 150;
  s.setAttribute('width', String(w * 4)); s.setAttribute('height', String(h * 4));
  const xml = new XMLSerializer().serializeToString(s).replace(/currentColor/g, color);
  const img = new Image();
  await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('svg')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml); });
  return img;
}
