import { signal, effect } from '@preact/signals';
import { startIdentities } from './domain/identity';
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'preact/hooks';
import { MogeumDB, defaultSettings } from './db/schema';
import { seedDemo, resetEmpty } from './db/seed';
import type { Settings } from './domain/types';

export const db = new MogeumDB();

const bootTheme = ((): Settings['theme'] => { try { const q = new URLSearchParams(location.search).get('theme') || localStorage.getItem('mogeum-theme'); return q === 'dark' || q === 'light' ? q : 'auto'; } catch { return 'auto'; } })();
const bootRm = (() => { try { return localStorage.getItem('mogeum-rm') === '1' || new URLSearchParams(location.search).get('rm') === '1'; } catch { return false; } })();
const bootSolid = (() => { try { return localStorage.getItem('mogeum-solid') === '1'; } catch { return false; } })();
export const settings = signal<Settings>({ ...defaultSettings, theme: bootTheme, reduceMotion: bootRm, solid: bootSolid });
export const now = signal(Date.now());
export const extraction = signal<import('./domain/prepare').PrepareState | null>(null);
export const prepareOpen = signal<{ pick?: number; where?: 'home' | 'out'; preset?: { place?: string; price?: string; pastry?: string }; /** boisson choisie dans l'assistant */ custom?: import('./domain/contexts').Pick; /** id d'une entrée maison à refaire */ redo?: number; /** reprendre un brouillon existant malgré la boisson choisie */ resume?: boolean } | null>(null);
/** Mode de l'accueil : Maison (préparer) ou Dehors (noter vite). Mémorisé sur l'appareil. */
const readMode = (): 'home' | 'out' => { try { return localStorage.getItem('mogeum-mode') === 'out' ? 'out' : 'home'; } catch { return 'home'; } };
/** Préremplissage du formulaire « Comparer un paquet » (lien direct #sachet). */
export const buyPreset = signal<{ name?: string; price?: string; weight?: string } | null>(null);
export const homeMode = signal<'home' | 'out'>(readMode());
export const setHomeMode = (m: 'home' | 'out') => { homeMode.value = m; try { localStorage.setItem('mogeum-mode', m); } catch { /* stockage indisponible */ } };
export const settingsOpen = signal(false);
export const toast = signal<string | null>(null);
/** Vrai pendant la création des données de démonstration (premier lancement). */
/** Écran d'attente dès le premier rendu quand une première préparation du carnet est probable (évite un flash d'écran vide). */
const mayBoot = (() => { try { const q = new URLSearchParams(location.search); return (!localStorage.getItem('mogeum-booted') || !!q.get('demo')) && !q.get('empty'); } catch { return false; } })();
export const seeding = signal(mayBoot);
export const weather = signal<import('./domain/context').Weather | undefined>(undefined);

/** Charge la météo à la demande (chunk séparé) si l'utilisateur l'a activée. */
export async function refreshWeather(ask = false) {
  if (!settings.value.weather) { weather.value = undefined; return; }
  const m = await import('./services/weather');
  const fresh = m.readCache();
  if (fresh) { weather.value = fresh; return; }
  // Périmée : on recharge (position déjà accordée ou dernière position arrondie) ; en dernier recours on garde l'ancienne valeur.
  weather.value = (ask ? await m.locateAndFetch() : await m.refreshQuietly()) ?? m.readCache(6 * 3_600_000);
}

setInterval(() => { now.value = Date.now(); }, 60_000);
// Météo : rechargée toutes les 30 min tant que l'app est ouverte (si elle est activée), pour que l'ambiance suive.
setInterval(() => { void refreshWeather(false); }, 30 * 60_000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshWeather(false); });

/** Abonnement à une requête Dexie : l'écran se met à jour dès que la base change. */
export function useLive<T>(fn: () => Promise<T> | T, deps: unknown[] = []): T | undefined {
  const [v, setV] = useState<T | undefined>(undefined);
  useEffect(() => {
    const sub = liveQuery(fn).subscribe({ next: setV, error: (e) => console.error(e) });
    return () => sub.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return v;
}

export async function updateSettings(patch: Partial<Settings>) {
  const next = { ...settings.value, ...patch };
  settings.value = next;
  await db.settings.put(next);
}

/** Une fois le carnet vidé ou une sauvegarde importée, on ne propose plus les données de démo (mémorisé sur l'appareil). */
const NODEMO = 'mogeum-nodemo';
export const demoDismissed = signal<boolean>((() => { try { return localStorage.getItem(NODEMO) === '1'; } catch { return false; } })());
export function dismissDemo(on = true) { demoDismissed.value = on; try { localStorage.setItem(NODEMO, on ? '1' : '0'); } catch { /* indisponible */ } }

export async function loadDemo() { dismissDemo(false); await seedDemo(db); settings.value = (await db.settings.get('main')) ?? defaultSettings; }
export async function loadEmpty() {
  await resetEmpty(db);
  dismissDemo(true);
  try { for (const k of ['mogeum-share-id', 'mogeum-tea-id', 'mogeum-weather']) localStorage.removeItem(k); } catch { /* ignoré */ }
  settings.value = (await db.settings.get('main')) ?? defaultSettings; }

/** Paramètres d'URL utiles à la démo et aux tests : ?demo=1 ?empty=1 ?ctx=halloween ?theme=dark */
let resolveBooted!: () => void;
/** Résolue quand la base est prête (données de démo ou carnet vide appliqués) : les liens directs écrivent après. */
export const booted = new Promise<void>((r) => { resolveBooted = r; });

export async function bootstrap() {
  startIdentities(db);
  const q = new URLSearchParams(location.search);
  const firstRun = (await db.entries.count()) === 0 && !(await db.settings.get('main'));
  // Les liens ?empty=1 et ?demo=1 effacent le carnet : ignorés une fois le mode perso choisi (carnet vidé ou sauvegarde importée).
  const wipeOk = !demoDismissed.value;
  if (q.get('empty') && wipeOk) await resetEmpty(db);
  else if ((q.get('demo') && wipeOk) || firstRun) { seeding.value = true; try { await seedDemo(db); } finally { seeding.value = false; } }
  seeding.value = false;
  // On retire ces paramètres de l'adresse pour qu'un rechargement ne rejoue pas l'effacement.
  if (q.has('empty') || q.has('demo')) { q.delete('empty'); q.delete('demo'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); }
  try { localStorage.setItem('mogeum-booted', '1'); } catch { /* ignoré */ }
  const s = (await db.settings.get('main')) ?? defaultSettings;
  const patch: Partial<Settings> = {};
  if (q.get('ctx')) patch.forcedContext = q.get('ctx') ?? undefined;
  if (q.get('theme')) patch.theme = q.get('theme') as Settings['theme'];
  if (q.get('rm')) patch.reduceMotion = q.get('rm') === '1';
  settings.value = { ...s, ...patch };
  resolveBooted();
  try { await navigator.storage?.persist?.(); } catch { /* ignoré */ }
}

/** Applique thème, transparence et mouvement sur <html>. */
export function applyPrefs() {
  const html = document.documentElement;
  const mq = window.matchMedia('(prefers-color-scheme: dark)');
  const run = () => {
    const s = settings.value;
    const dark = s.theme === 'dark' || (s.theme === 'auto' && mq.matches);
    html.dataset.theme = dark ? 'dark' : 'light';
    html.classList.toggle('solid', s.solid);
    html.classList.toggle('rm', s.reduceMotion);
    if (s.accent) html.style.setProperty('--ac', s.accent); else html.style.removeProperty('--ac');
    try { localStorage.setItem('mogeum-theme', s.theme); localStorage.setItem('mogeum-rm', s.reduceMotion ? '1' : '0'); localStorage.setItem('mogeum-solid', s.solid ? '1' : '0'); } catch { /* ignoré */ }
  };
  effect(run);
  mq.addEventListener('change', run);
}

/** Assistant (Maison) : une seule feuille, trois portes (juste noter, rituel, mode libre). */
export interface AssistantReq { door?: 'noter' | 'rituel' | 'libre'; /** index d'une suggestion du moment */ pick?: number; /** refaire une boisson déjà notée */ redo?: number; beanId?: number; recipeId?: string; presetName?: string; /** boisson déjà choisie (ex. depuis une recette) */ pickObj?: import('./domain/contexts').Pick }
export const assistantOpen = signal<AssistantReq | null>(null);
export const openAssistant = (r: AssistantReq = {}) => { assistantOpen.value = r; };
/** Passer de Maison à Dehors (ou l'inverse) ramène toujours à l'Accueil : les onglets ne sont pas les mêmes. */
export const switchMode = (m: 'home' | 'out') => { setHomeMode(m); if (location.hash !== '#today') location.hash = '#today'; };
