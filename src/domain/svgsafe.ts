/**
 * Nettoie un SVG importé : seules des formes simples sont gardées, sans script, image, lien externe ni style.
 * On reconstruit le balisage à partir d'une liste blanche (aucun texte, aucun attribut inconnu).
 */
const TAGS = new Set(['g', 'path', 'circle', 'ellipse', 'rect', 'line', 'polyline', 'polygon']);
const ATTRS = new Set(['d', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y', 'width', 'height', 'x1', 'y1', 'x2', 'y2', 'points', 'fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'fill-opacity', 'stroke-opacity', 'fill-rule', 'transform']);
const MAX = 200_000;

export interface SafeSvg { ok: true; viewBox: string; markup: string }
export type SvgResult = SafeSvg | { ok: false; error: string };

const esc = (v: string) => v.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const badValue = (v: string) => /javascript:|data:|url\s*\(|expression|<|&#/i.test(v);

export function sanitizeSvg(text: string): SvgResult {
  if (text.length > MAX) return { ok: false, error: 'SVG trop lourd (200 Ko maximum).' };
  const src = text.replace(/<!--[\s\S]*?-->/g, '').replace(/<\?[\s\S]*?\?>/g, '').replace(/<!DOCTYPE[^>]*>/gi, '');
  const root = src.match(/<svg\b([^>]*)>/i);
  if (!root) return { ok: false, error: 'Ce fichier n’est pas un SVG.' };
  const vb = root[1].match(/viewBox\s*=\s*"([^"]+)"/i)?.[1]?.trim();
  const nums = vb?.split(/[\s,]+/).map(Number);
  let viewBox = '0 0 100 100';
  if (nums && nums.length === 4 && nums.every(Number.isFinite) && nums[2] > 0 && nums[3] > 0) viewBox = nums.join(' ');
  else {
    const w = parseFloat(root[1].match(/\bwidth\s*=\s*"([\d.]+)/i)?.[1] ?? ''), h = parseFloat(root[1].match(/\bheight\s*=\s*"([\d.]+)/i)?.[1] ?? '');
    if (w > 0 && h > 0) viewBox = `0 0 ${w} ${h}`;
  }
  const body = src.slice(root.index! + root[0].length);
  const re = /<(\/?)([a-zA-Z][\w:-]*)((?:\s+[^\s=>/<]+(?:\s*=\s*(?:"[^"]*"|'[^']*'))?)*)\s*(\/?)>/g;
  let out = ''; let m: RegExpExecArray | null; let depth = 0; let shapes = 0;
  while ((m = re.exec(body))) {
    const [, close, tagRaw, attrsRaw, self] = m; const tag = tagRaw.toLowerCase();
    if (tag === 'svg') continue;
    if (!TAGS.has(tag)) { if (['script', 'foreignobject', 'image', 'use', 'style', 'iframe'].includes(tag) && !close) return { ok: false, error: `Élément non autorisé : <${tag}>.` }; continue; }
    if (close) { if (tag === 'g' && depth > 0) { out += '</g>'; depth--; } continue; }
    let attrs = '';
    for (const a of attrsRaw.matchAll(/([^\s=>/<]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g)) {
      const name = a[1].toLowerCase(); const val = a[2] ?? a[3] ?? '';
      if (name.startsWith('on')) return { ok: false, error: 'Les gestionnaires d’événements ne sont pas autorisés.' };
      if (!ATTRS.has(name) || badValue(val)) continue;
      attrs += ` ${name}="${esc(val)}"`;
    }
    if (tag === 'g') { out += `<g${attrs}>`; if (self) out += '</g>'; else depth++; } else { out += `<${tag}${attrs}/>`; shapes++; }
  }
  while (depth-- > 0) out += '</g>';
  if (shapes === 0) return { ok: false, error: 'Aucune forme simple (path, cercle, rectangle…) trouvée dans ce SVG.' };
  return { ok: true, viewBox, markup: out };
}
