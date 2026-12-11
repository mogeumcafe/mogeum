import { CONTEXTS, type Ctx, type CtxInfo } from './contexts';
import { activeFetes, season, type FeteKey } from './holidays';
import type { Settings } from './types';

export interface Weather { tempC: number; rain: boolean; snow: boolean }
export interface ResolvedContext { ctx: Ctx; tag: string; greet: string }

const hourGreeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 12 ? 'Bon matin' : h < 18 ? 'Bon après-midi' : 'Bonsoir');

/** Priorité : fête ou mode > météo > saison > heure (CLAUDE.md §2.7). */
export function resolveContext(date: Date, settings: Pick<Settings, 'birthdays' | 'ramadanOffset' | 'eidOffset' | 'forcedContext'>, weather?: Weather, enabled?: Partial<Record<FeteKey, boolean>>): ResolvedContext {
  const info: CtxInfo = { temp: weather ? Math.round(weather.tempC) : undefined };
  const pick = (key: string, extra: CtxInfo = {}): ResolvedContext => {
    const ctx = CONTEXTS[key];
    return { ctx, tag: ctx.tag({ ...info, ...extra }), greet: ctx.greet ?? hourGreeting(date.getHours()) };
  };
  if (settings.forcedContext && CONTEXTS[settings.forcedContext]) return pick(settings.forcedContext);

  const fetes = activeFetes(date, { birthdays: settings.birthdays, ramadanOffset: settings.ramadanOffset, eidOffset: settings.eidOffset, enabled });
  const order: FeteKey[] = ['anniv', 'aid', 'ramadan', 'noel', 'paques', 'valentin', 'halloween', 'black', 'scolaires'];
  const f = order.map((k) => fetes.find((x) => x.key === k)).find(Boolean);
  if (f) return pick(f.key, { daysUntil: f.daysUntil, label: f.label });

  if (weather) {
    if (weather.snow) return pick('neige');
    if (weather.rain) return pick('pluie');
    if (weather.tempC >= 30) return pick('canicule');
  }
  const s = season(date);
  return pick(s === 'ete' ? 'ete' : s);
}
