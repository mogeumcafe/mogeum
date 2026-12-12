// Catalogue de matériel et réglages de départ (points de départ indicatifs, à affiner — CLAUDE.md §4.6).
export interface GearItem { id: string; name: string; sub: string; d: string }
export interface GearCat { title: string; color: string; items: GearItem[] }

export const GEAR_CATS: GearCat[] = [
  { title: 'Machine et paniers', color: 'var(--esp)', items: [
    { id: 'bambino', name: 'Bambino Plus', sub: 'Sage', d: 'M5 8h14v10H5zM8 8V5h8v3M9 18v2M15 18v2' },
    { id: 'pdn', name: 'Double', sub: 'non pressurisé', d: 'M6 8h12l-1 9H7zM9 8V5h6v3' },
    { id: 'pdp', name: 'Double', sub: 'pressurisé', d: 'M6 8h12l-1 9H7zM9 8V5h6v3M9 12h6' },
    { id: 'psn', name: 'Simple', sub: 'non pressurisé', d: 'M8 8h8l-1 9H9zM10 8V5h4v3' },
    { id: 'psp', name: 'Simple', sub: 'pressurisé', d: 'M8 8h8l-1 9H9zM10 8V5h4v3M10 12h4' }] },
  { title: 'Méthodes café', color: 'var(--fil)', items: [
    { id: 'moka', name: 'Cafetière moka', sub: 'Mokapot', d: 'M9 4h6l2 6-2 10H9L7 10zM9 10h6' },
    { id: 'v60h', name: 'V60 Hario', sub: 'Dripper 02', d: 'M5 5h14l-5 8v5h-4v-5zM8 20h8' },
    { id: 'kalita', name: 'Kalita Wave', sub: 'Dripper 185', d: 'M5 6h14l-3 8H8zM9 14v6h6v-6' },
    { id: 'piston', name: 'Piston', sub: 'French press', d: 'M8 8h8v12H8zM12 3v5M9 3h6' },
    { id: 'aero', name: 'AeroPress', sub: '', d: 'M9 3h6v6H9zM8 9h8v11H8z' },
    { id: 'chemex', name: 'Chemex', sub: '6 tasses', d: 'M7 4h10l-4 7 4 9H7l4-9z' },
    { id: 'cold', name: 'Cold brew', sub: 'Bocal', d: 'M8 3h8v3l1 3v11H7V9l1-3zM7 13h10' }] },
  { title: 'Thé et matcha', color: 'var(--lil)', items: [
    { id: 'theiere', name: 'Théière', sub: '', d: 'M7 9h10v7a3 3 0 0 1-3 3h-4a3 3 0 0 1-3-3zM17 11h3M9 9V6h6v3' },
    { id: 'gaiwan', name: 'Gaiwan', sub: '120 ml', d: 'M5 10h14l-2 8H7zM7 10c0-3 10-3 10 0' },
    { id: 'bouil', name: 'Bouilloire', sub: 'Température réglable', d: 'M7 9h10l-1 10H8zM17 12h3M9 9V6h6v3M5 9c2 0 2-2 4-2' },
    { id: 'fouet', name: 'Fouet matcha', sub: 'Chasen', d: 'M12 3v8M8 11c0 6 2 9 4 9s4-3 4-9z' },
    { id: 'infuseur', name: 'Infuseur', sub: 'Boule ou panier', d: 'M12 3a5 5 0 1 0 0 10a5 5 0 0 0 0-10zM12 13v7' }] },
  { title: 'Accessoires de barista', color: 'var(--ice)', items: [
    { id: 'tamper', name: 'Tamper', sub: 'De base', d: 'M12 3v8M7 11h10v4H7zM9 15v5h6v-5' },
    { id: 'balance', name: 'Balance', sub: 'Avec minuteur', d: 'M5 17h14l-2-8H7zM12 9V6M10 6h4' },
    { id: 'pichet', name: 'Pichet à lait', sub: '350 ml', d: 'M7 8h10l-1 11H8zM17 10h3v5h-3M7 8l2-3h6l2 3' },
    { id: 'casserole', name: 'Casserole', sub: 'Lait, chai', d: 'M5 9h12l-1 10H6zM17 11h3' },
    { id: 'thermo', name: 'Thermomètre', sub: 'Lait et thé', d: 'M12 4v11a3 3 0 1 0 0 0M10 4h4' },
    { id: 'wdt', name: 'Outil WDT', sub: 'Aiguilles', d: 'M12 3v9M8 12l4 9 4-9' },
    { id: 'tapis', name: 'Tapis de tamper', sub: '', d: 'M4 16h16v3H4zM8 16l1-5h6l1 5' },
    { id: 'knock', name: 'Knock box', sub: 'Bac à marc', d: 'M5 9h14v10H5zM8 9V6h8v3' },
    { id: 'brosse', name: 'Brosse', sub: 'Nettoyage', d: 'M8 20l3-9h2l3 9zM11 11V4h2v7' },
    { id: 'filtres', name: 'Filtres papier', sub: 'V60 / Kalita', d: 'M6 4h12v16H6zM9 8h6M9 12h6' }] }
];

export const DEFAULT_OWN: Record<string, boolean> = {
  bambino: true, pdn: true, pdp: true, psn: true, psp: true, moka: true, kalita: true, tamper: true, balance: true, pichet: true, brosse: true, filtres: true
};

export const GRINDERS: [string, string][] = [
  ['Timemore C5s ESP Pro', 'manuel · espresso'], ['Timemore C2', 'manuel'], ['Comandante C40', 'manuel'], ['1Zpresso', 'manuel'],
  ['Niche Zero', 'électrique'], ['Eureka Mignon', 'électrique'], ['Baratza Encore', 'électrique'], ['Sage Smart Grinder Pro', 'électrique'], ['Autre moulin…', 'à saisir']
];

export const BASKETS: { id: string; name: string; dose: number; yieldG: number }[] = [
  { id: 'dn', name: 'Double non pressurisé', dose: 18, yieldG: 36 },
  { id: 'dp', name: 'Double pressurisé', dose: 16, yieldG: 32 },
  { id: 'sn', name: 'Simple non pressurisé', dose: 9, yieldG: 18 },
  { id: 'sp', name: 'Simple pressurisé', dose: 8, yieldG: 16 }
];

export const GRIND_METHODS: { id: string; name: string; range: string; def: number }[] = [
  { id: 'esp', name: 'Espresso', range: '8 – 11', def: 9 }, { id: 'moka', name: 'Moka', range: '12 – 16', def: 14 },
  { id: 'v60', name: 'V60 Hario', range: '19 – 24', def: 22 }, { id: 'kalita', name: 'Kalita Wave', range: '20 – 25', def: 23 }, { id: 'piston', name: 'Piston', range: '25 – 30', def: 28 },
  { id: 'aero', name: 'AeroPress', range: '14 – 20', def: 16 }, { id: 'chemex', name: 'Chemex', range: '24 – 28', def: 26 },
  { id: 'cold', name: 'Cold brew', range: '28 – 32', def: 30 }
];

export const WATER_TEMPS: { id: string; name: string; def: number }[] = [
  { id: 'filtre', name: 'Café filtre', def: 93 }, { id: 'vert', name: 'Thé vert', def: 80 }, { id: 'blanc', name: 'Thé blanc', def: 85 },
  { id: 'oolong', name: 'Oolong', def: 90 }, { id: 'noir', name: 'Thé noir', def: 95 }, { id: 'pu', name: 'Pu-erh', def: 98 }, { id: 'matcha', name: 'Matcha', def: 78 }
];

export const TOOL_DOSES: { id: string; name: string; unit: string; def: number; ratio: number }[] = [
  { id: 'v60', name: 'V60 Hario', unit: 'g', def: 15, ratio: 16 }, { id: 'kalita', name: 'Kalita Wave', unit: 'g', def: 16, ratio: 16 }, { id: 'moka', name: 'Mokapot (3 tasses)', unit: 'g', def: 15, ratio: 10 },
  { id: 'piston', name: 'Piston', unit: 'g', def: 30, ratio: 15 }, { id: 'aero', name: 'AeroPress', unit: 'g', def: 15, ratio: 13 },
  { id: 'chemex', name: 'Chemex', unit: 'g', def: 30, ratio: 16 }, { id: 'cold', name: 'Cold brew', unit: 'g', def: 60, ratio: 16 }
];

export interface GearState {
  own: Record<string, boolean>; grinder: number; basket: string; baskets: Record<string, [number, number]>;
  autoTemp: number; autoTex: number; grind: Record<string, number>; temps: Record<string, number>; doses: Record<string, number>;
  /** Réglages de mouture mémorisés par moulin : changer de moulin ne perd pas les réglages de l'autre. */
  grindBy?: Record<string, Record<string, number>>;
  /** Noms saisis à la main (« Autre moulin… », autre machine). */
  grinderName?: string; machineName?: string;
  /** Matériel hors catalogue, ajouté par l'utilisateur (coché via `own`). */
  custom?: { id: string; name: string; cat: string }[];
}
export const defaultGear = (): GearState => ({
  own: { ...DEFAULT_OWN }, grinder: 0, basket: 'dn', baskets: Object.fromEntries(BASKETS.map((b) => [b.id, [b.dose, b.yieldG] as [number, number]])),
  autoTemp: 1, autoTex: 1, grind: Object.fromEntries(GRIND_METHODS.map((g) => [g.id, g.def])), temps: Object.fromEntries(WATER_TEMPS.map((g) => [g.id, g.def])),
  doses: Object.fromEntries(TOOL_DOSES.map((g) => [g.id, g.def]))
});

/** Remet à niveau un réglage enregistré : `v60k` (ancien « V60 Kalita ») devient `kalita`, les clés manquantes reprennent leur défaut. */
export function migrateGear(g: GearState): GearState {
  const d = defaultGear();
  const own = { ...g.own };
  if ('v60k' in own) { if (own.v60k) own.kalita = true; delete own.v60k; }
  return { ...d, ...g, own, baskets: { ...d.baskets, ...g.baskets }, grind: { ...d.grind, ...g.grind }, temps: { ...d.temps, ...g.temps }, doses: { ...d.doses, ...g.doses } };
}

/** Profil d'outil importable (JSON) : { outil, modele, reglages, unite } */
export interface ToolProfile { outil: string; modele: string; reglages: Record<string, number>; unite?: string }
export function parseProfile(text: string): { ok: true; profile: ToolProfile } | { ok: false; error: string } {
  try {
    const j = JSON.parse(text);
    if (typeof j.outil !== 'string' || typeof j.modele !== 'string' || typeof j.reglages !== 'object' || j.reglages === null) return { ok: false, error: 'Profil invalide : « outil », « modele » et « reglages » sont requis.' };
    for (const v of Object.values(j.reglages)) if (typeof v !== 'number' || !isFinite(v)) return { ok: false, error: 'Les réglages doivent être des nombres.' };
    return { ok: true, profile: { outil: j.outil, modele: j.modele, reglages: j.reglages, unite: typeof j.unite === 'string' ? j.unite : undefined } };
  } catch { return { ok: false, error: 'Fichier JSON illisible.' }; }
}

/** Applique un profil importé au réglage de mouture (outil « moulin ») ou aux doses. */
export function applyProfile(g: GearState, p: ToolProfile): GearState {
  const next: GearState = { ...g, grind: { ...g.grind }, doses: { ...g.doses } };
  if (p.outil === 'moulin') for (const [k, v] of Object.entries(p.reglages)) if (Object.hasOwn(next.grind, k)) next.grind[k === 'espresso' ? 'esp' : k] = v;
  if (p.outil === 'moulin' && 'espresso' in p.reglages) next.grind.esp = p.reglages.espresso;
  return next;
}

export const CUSTOM_CATS = ['Machine et paniers', 'Méthodes café', 'Thé et matcha', 'Accessoires de barista', 'Autre'];

/** Nom affiché du moulin : celui du catalogue, ou celui saisi pour « Autre moulin… ». */
export const grinderLabel = (g: GearState) => (GRINDERS[g.grinder]?.[0] === 'Autre moulin…' ? g.grinderName?.trim() || 'Mon moulin' : GRINDERS[g.grinder]?.[0] ?? 'Mon moulin');
const grinderKey = (g: GearState) => String(g.grinder);

/** Change de moulin : on range les clics actuels sous l'ancien, on reprend ceux déjà réglés pour le nouveau, sinon les valeurs de départ. */
export function switchGrinder(g: GearState, next: number): GearState {
  if (next === g.grinder) return g;
  const by = { ...(g.grindBy ?? {}), [grinderKey(g)]: { ...g.grind } };
  const restored = { ...defaultGear().grind, ...(by[String(next)] ?? {}) };
  return { ...g, grinder: next, grind: { ...restored }, grindBy: by };
}

export function addCustomTool(g: GearState, name: string, cat: string): GearState {
  const n = name.trim();
  if (!n) return g;
  const id = 'c-' + n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '-' + Date.now().toString(36);
  return { ...g, custom: [...(g.custom ?? []), { id, name: n, cat }], own: { ...g.own, [id]: true } };
}
export function removeCustomTool(g: GearState, id: string): GearState {
  const own = { ...g.own }; delete own[id];
  return { ...g, custom: (g.custom ?? []).filter((c) => c.id !== id), own };
}
