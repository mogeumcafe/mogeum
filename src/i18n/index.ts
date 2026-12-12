import { effect } from '@preact/signals';
import { settings } from '../state';

/**
 * Mode anglais : l'app est écrite en français ; en anglais, les textes sont traduits à l'affichage à partir d'un dictionnaire
 * (src/i18n/en.json) et de quelques gabarits à nombres. Un texte absent du dictionnaire reste en français : jamais de clé brute.
 */
export type Lang = 'fr' | 'en';
export const currentLang = (): Lang => (settings.value.lang === 'en' ? 'en' : 'fr');
/** Locale des dates et des nombres. */
export const loc = () => (currentLang() === 'en' ? 'en-GB' : 'fr-FR');

type Rule = [RegExp, (m: RegExpMatchArray) => string];
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const RULES: Rule[] = [
  [/^(\d+) boissons? dans le carnet$/, (m) => `${m[1]} ${plural(+m[1], 'drink', 'drinks')} in the journal`],
  [/^(\d+) visites?$/, (m) => `${m[1]} ${plural(+m[1], 'visit', 'visits')}`],
  [/^(\d+) étapes?$/, (m) => `${m[1]} ${plural(+m[1], 'step', 'steps')}`],
  [/^(\d+) adresses?$/, (m) => `${m[1]} ${plural(+m[1], 'place', 'places')}`],
  [/^Encore (.+)$/, (m) => `${m[1].replace(/^(\d+) h (\d+)$/, '$1 h $2')} left`],
  [/^Prêt : à filtrer et servir$/, () => 'Ready: strain and serve'],
  [/^Chrono (\d+ s|\d+ min.*)$/, (m) => `Timer ${m[1]}`],
  [/^Lancer (\d+) h$/, (m) => `Start ${m[1]} h`],
  [/^(\d+) boissons?$/, (m) => `${m[1]} ${plural(+m[1], 'drink', 'drinks')}`],
  [/^Étape (\d+) sur (\d+)$/, (m) => `Step ${m[1]} of ${m[2]}`]
];

let dict: Record<string, string> = {};
const ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
const origText = new WeakMap<Text, { fr: string; en: string }>();
const origAttr = new WeakMap<Element, Record<string, { fr: string; en: string }>>();

export function translate(s: string): string {
  const t = s.trim();
  if (!t) return s;
  const hit = dict[t] ?? RULES.reduce<string | undefined>((a, [re, fn]) => a ?? (re.test(t) ? fn(t.match(re)!) : undefined), undefined);
  return hit === undefined ? s : s.replace(t, hit);
}

function doText(n: Text) {
  const cur = n.data; const saved = origText.get(n);
  if (saved && cur === saved.en) return;                     // déjà traduit par nous
  const en = translate(cur);
  if (en !== cur) { origText.set(n, { fr: cur, en }); n.data = en; } else origText.delete(n);
}
function doAttrs(el: Element) {
  for (const a of ATTRS) {
    const v = el.getAttribute(a); if (v === null) continue;
    const rec = origAttr.get(el) ?? {}; if (rec[a] && v === rec[a].en) continue;
    const en = translate(v);
    if (en !== v) { rec[a] = { fr: v, en }; origAttr.set(el, rec); el.setAttribute(a, en); } else if (rec[a]) { delete rec[a]; }
  }
}
function walk(root: Node, fn: (n: Text) => void, fa: (e: Element) => void) {
  if (root.nodeType === 3) { fn(root as Text); return; }
  if (root.nodeType !== 1) return;
  const el = root as Element;
  if (['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE'].includes(el.tagName)) return;
  fa(el);
  el.childNodes.forEach((c) => walk(c, fn, fa));
}
function restore(root: Node) {
  walk(root, (n) => { const s = origText.get(n); if (s && n.data === s.en) n.data = s.fr; origText.delete(n); },
    (e) => { const r = origAttr.get(e); if (r) for (const [a, v] of Object.entries(r)) if (e.getAttribute(a) === v.en) e.setAttribute(a, v.fr); origAttr.delete(e); });
}

let obs: MutationObserver | null = null;
async function start() {
  if (obs) return;
  if (!Object.keys(dict).length) dict = (await import('./en.json')).default as Record<string, string>;
  document.documentElement.lang = 'en';
  walk(document.body, doText, doAttrs);
  obs = new MutationObserver((muts) => {
    for (const m of muts) {
      if (m.type === 'characterData') doText(m.target as Text);
      else if (m.type === 'attributes') doAttrs(m.target as Element);
      else m.addedNodes.forEach((n) => walk(n, doText, doAttrs));
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function stop() {
  obs?.disconnect(); obs = null;
  document.documentElement.lang = 'fr';
  restore(document.body);
}

/** À appeler une fois : suit le réglage de langue. */
export function initI18n() {
  effect(() => { if (settings.value.lang === 'en') void start(); else stop(); });
}
