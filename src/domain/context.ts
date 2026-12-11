import { CONTEXTS, type Ctx, type CtxInfo } from './contexts';
import { activeFetes, customFeteState, season, type FeteKey } from './holidays';
import { BGS, DRINKS } from '../data/fetes';
import type { Costume, Fx, Pick as DrinkPick } from './contexts';
import type { CustomFete, Settings } from './types';

export interface Weather { tempC: number; rain: boolean; snow: boolean }
export interface ResolvedContext { ctx: Ctx; tag: string; greet: string }

const hourGreeting = (h: number) => (h < 5 ? 'Bonne nuit' : h < 12 ? 'Bon matin' : h < 18 ? 'Bon après-midi' : 'Bonsoir');

/** Priorité : fête ou mode > météo > saison > heure (CLAUDE.md §2.7). */
export function resolveContext(date: Date, settings: Pick<Settings, 'birthdays' | 'ramadanOffset' | 'eidOffset' | 'forcedContext'> & Partial<Pick<Settings, 'customFetes' | 'fetesOff'>>, weather?: Weather, enabled?: Partial<Record<FeteKey, boolean>>): ResolvedContext {
  const info: CtxInfo = { temp: weather ? Math.round(weather.tempC) : undefined };
  const pick = (key: string, extra: CtxInfo = {}): ResolvedContext => {
    const ctx = CONTEXTS[key];
    return { ctx, tag: ctx.tag({ ...info, ...extra }), greet: ctx.greet ?? hourGreeting(date.getHours()) };
  };
  if (settings.forcedContext && CONTEXTS[settings.forcedContext]) return pick(settings.forcedContext);

  const off = Object.fromEntries((settings.fetesOff ?? []).map((k) => [k, false]));
  const fetes = activeFetes(date, { birthdays: settings.birthdays, ramadanOffset: settings.ramadanOffset, eidOffset: settings.eidOffset, enabled: { ...off, ...enabled } });
  const order: FeteKey[] = ['anniv', 'aid', 'ramadan', 'noel', 'paques', 'valentin', 'halloween', 'black', 'scolaires'];
  const mine = (settings.customFetes ?? []).map((cf) => ({ cf, st: customFeteState(cf, date) })).find((x) => x.st.active);
  if (mine && !fetes.some((x) => x.key === 'anniv')) return customResolved(mine.cf, mine.st.daysUntil, date);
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

function customResolved(cf: CustomFete, daysUntil: number, date: Date): ResolvedContext {
  const bg = BGS[cf.bg % BGS.length];
  const picks: DrinkPick[] = cf.picks.map((n) => { const d = DRINKS.find((x) => x.name === n) ?? DRINKS[0]; return { name: d.name, reason: `Pour ${cf.name}`, iced: d.iced, color: d.color, cat: d.cat }; });
  const ctx: Ctx = {
    key: 'custom:' + cf.id, label: cf.name, tag: () => (daysUntil > 0 ? `${cf.name} · dans ${daysUntil} jour${daysUntil > 1 ? 's' : ''}` : cf.name),
    bubble: `C’est ${cf.name} !`, light: bg.light, dark: bg.dark, costume: [cf.costume as Costume], fx: cf.fx as Fx, picks
  };
  return { ctx, tag: ctx.tag({}), greet: hourGreeting(date.getHours()) };
}
