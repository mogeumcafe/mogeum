import type { Cat, Entry, Timing } from './types';
import type { MyStep } from './myrecipes';

/** Rituel : un chrono total et des voies (Moudre, Shot, Lait…) qui se lancent indépendamment et peuvent tourner en même temps. */
export type LaneKind = 'moudre' | 'shot' | 'lait' | 'versement' | 'infusion' | 'libre';
export interface Lane { id: string; kind: LaneKind; label: string; hint?: string; startAt?: number; endAt?: number; /** durée cible, en secondes (signal à la fin) */ targetS?: number; noTimer?: boolean }
export interface Ritual { v: 1; createdAt?: number; /** contexte de la boisson, gardé pour la reprise après fermeture de l'app */ syrup?: string; beanId?: number; redoId?: number; startAt?: number; endAt?: number; lanes: Lane[]; name: string; cat: Cat; iced: boolean; free: boolean }

export const LANE_LABEL: Record<LaneKind, string> = { moudre: 'Moudre', shot: 'Shot', lait: 'Lait', versement: 'Versement', infusion: 'Infusion', libre: 'Étape libre' };
export const PRESET_LANES: LaneKind[] = ['moudre', 'shot', 'lait', 'versement', 'infusion'];
const MAX_AGE = 6 * 3_600_000;

const mk = (kind: LaneKind, hint?: string, targetS?: number): Lane => ({ id: kind, kind, label: LANE_LABEL[kind], hint, targetS });

/** Voies proposées d'office selon la boisson ; en mode libre on part de zéro. */
export function lanesFor(cat: Cat, hints: { grind?: string; milk?: string; shot?: string } = {}): Lane[] {
  if (cat === 'latte') return [mk('moudre', hints.grind), mk('shot', hints.shot, 30), mk('lait', hints.milk)];
  if (cat === 'espresso') return [mk('moudre', hints.grind), mk('shot', hints.shot, 30)];
  if (cat === 'filtre') return [mk('moudre', hints.grind), mk('versement', 'Verse à ton rythme ; pour Hoffmann ou 4:6, le guide donne la pesée et le chrono.')];
  return [mk('infusion')];
}

export const newRitual = (name: string, cat: Cat, iced: boolean, lanes: Lane[], free = false): Ritual => ({ v: 1, createdAt: Date.now(), name, cat, iced, lanes, free });

const setLane = (r: Ritual, id: string, f: (l: Lane) => Lane): Ritual => ({ ...r, lanes: r.lanes.map((l) => (l.id === id ? f(l) : l)) });

/** Le chrono total démarre au premier geste. */
export function startLane(r: Ritual, id: string, now: number): Ritual {
  const t = setLane(r, id, (l) => (l.startAt !== undefined ? l : { ...l, startAt: now, endAt: undefined }));
  return t.startAt !== undefined ? t : { ...t, startAt: now };
}
export const stopLane = (r: Ritual, id: string, now: number): Ritual => setLane(r, id, (l) => (l.startAt !== undefined && l.endAt === undefined ? { ...l, endAt: now } : l));
export const restartLane = (r: Ritual, id: string): Ritual => setLane(r, id, (l) => ({ ...l, startAt: undefined, endAt: undefined }));
export const running = (l: Lane) => l.startAt !== undefined && l.endAt === undefined;

export function addLane(r: Ritual, kind: LaneKind, label: string, opts: { noTimer?: boolean; targetS?: number } = {}): Ritual {
  const clean = label.trim().slice(0, 40) || LANE_LABEL[kind];
  let id = `${kind}-${r.lanes.length + 1}`; while (r.lanes.some((l) => l.id === id)) id += 'x';
  return { ...r, lanes: [...r.lanes, { id, kind, label: clean, ...opts }] };
}
export const removeLane = (r: Ritual, id: string): Ritual => ({ ...r, lanes: r.lanes.filter((l) => l.id !== id) });

/** Terminer : les voies encore en cours s'arrêtent, le chrono total aussi. */
export function finish(r: Ritual, now: number): Ritual {
  const lanes = r.lanes.map((l) => (running(l) ? { ...l, endAt: now } : l));
  return { ...r, lanes, startAt: r.startAt ?? now, endAt: now };
}

export const laneMs = (l: Lane, now: number) => (l.startAt !== undefined ? Math.max(0, (l.endAt ?? now) - l.startAt) : 0);
export const totalMs = (r: Ritual, now: number) => (r.startAt !== undefined ? Math.max(0, (r.endAt ?? now) - r.startAt) : 0);

/** Temps relevés : seules les voies réellement lancées comptent. */
export function toTimings(r: Ritual, now: number): Timing[] {
  return r.lanes.filter((l) => l.startAt !== undefined).map((l) => ({ kind: l.kind, label: l.label, ms: laneMs(l, now) }));
}

/** Entrée du carnet : temps de chaque voie et temps total ; le shot alimente `timeS` comme le chrono d'extraction. */
export function applyToEntry(e: Entry, r: Ritual, now: number): Entry {
  const timings = toTimings(r, now);
  const shot = timings.find((t) => t.kind === 'shot');
  return { ...e, timings, totalMs: totalMs(r, now), ...(shot && shot.ms >= 1000 ? { timeS: Math.round(shot.ms / 1000) } : {}) };
}

/** Voies → étapes de « Mes recettes » : une voie qui démarre avant la fin de la précédente devient « en même temps ». */
export function toRecipeSteps(r: Ritual, now: number): MyStep[] {
  const lanes = r.lanes.filter((l) => l.startAt !== undefined).sort((a, b) => a.startAt! - b.startAt!);
  const out: MyStep[] = [];
  let prevEnd = 0;
  lanes.forEach((l, i) => {
    const end = l.endAt ?? now;
    const s: MyStep = { text: l.label };
    if (!l.noTimer && laneMs(l, now) >= 1000) s.timerS = Math.round(laneMs(l, now) / 1000);
    if (i > 0 && l.startAt! < prevEnd) s.withPrev = true;
    out.push(s); prevEnd = Math.max(prevEnd, end);
  });
  return out;
}

export function readRitual(raw: string | null, now: number): Ritual | null {
  if (!raw) return null;
  try {
    const r = JSON.parse(raw) as Ritual;
    if (r?.v !== 1 || !Array.isArray(r.lanes) || typeof r.name !== 'string') return null;
    if (now - (r.endAt ?? r.startAt ?? r.createdAt ?? now) > MAX_AGE) return null;
    return r;
  } catch { return null; }
}
