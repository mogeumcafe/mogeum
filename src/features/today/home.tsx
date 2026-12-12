import { useMemo } from 'preact/hooks';
import { loc } from '../../i18n';
import { homeMode, now, settings, settingsOpen, switchMode, weather } from '../../state';
import { experimental } from '../../services/experimental';
import { resolveContext } from '../../domain/context';
import { country, resolveLook } from '../../domain/wardrobe';
import { zoneById } from '../../domain/geotheme';
import { useAutoTheme, useLook, useCustomAccessory, useMyThemes } from '../lemur/Wardrobe';
import { Lemur } from '../../components/Lemur';
import { WeatherFx } from '../../components/WeatherFx';
import { StockRing } from '../../components/Ring';
import { LemurFace } from '../../components/Lemur';
import type { Bean, Syrup } from '../../domain/types';

/** Contexte du moment (fête > météo > saison > heure), partagé par les deux accueils. */
export function useHomeContext() {
  const date = new Date(now.value);
  const r = useMemo(() => resolveContext(date, settings.value, weather.value), [Math.floor(now.value / 60000), settings.value, weather.value]);
  return { date, ...r };
}

const SHORT_DATE: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'short' };

/** En-tête de l'accueil (planches v3) : repère du jour, puis la question de l'écran. */
export function HomeHead({ title }: { title: string }) {
  const { date, greet } = useHomeContext();
  return (
    <div class="home-head rise" style="animation-delay:.05s">
      <div class="hero-date">{greet} · {date.toLocaleDateString(loc(), SHORT_DATE)}</div>
      <h1 class="hd hero-greet">{title}</h1>
    </div>
  );
}

export function SettingsButton() {
  return (
    <button class="glass icon-glass set-fab" aria-label="Réglages" onClick={() => (settingsOpen.value = true)}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
    </button>
  );
}

/** Scène Maison : fond vivant et météo animée, Lemur-nim à gauche, bulle en verre, lien vers le thème. */
export function Scene({ empty }: { empty: boolean }) {
  const { ctx, tag } = useHomeContext();
  const [look] = useLook(); const customAcc = useCustomAccessory(); const myThemes = useMyThemes();
  const auto = useAutoTheme(weather.value);
  const worn = resolveLook(ctx.costume, look, myThemes, auto, !['ete', 'canicule', 'pluie', 'neige', 'hiver', 'printemps', 'automne'].includes(ctx.key) && !/^(matin|midi|soir|nuit|aprem)/.test(ctx.key));
  const zone = zoneById(look.geo, myThemes) ?? auto ?? country(look.country);
  const line = (!ctx.costume.some((c) => c !== 'gat') && zone?.line) || ctx.bubble;
  const themeName = zone?.name ?? 'Classique';
  return (
    <section class="scene rise" style={`--l1:${ctx.light[0]};--l2:${ctx.light[1]};--d1:${ctx.dark[0]};--d2:${ctx.dark[1]}`} aria-label="Scène">
      <WeatherFx fx={ctx.fx} />
      {!empty && <div class="scene-tag">{tag}</div>}
      <Lemur class={`bobby hero-lemur ${experimental.value.tail ? 'tail-on' : ''}`} size={132} costume={worn.costume} flag={worn.flag} custom={customAcc} />
      <div class="glass scene-bubble"><div class="scene-who">Lemur-nim</div><div class="scene-line">{empty ? 'Je suis Lemur-nim. Lance ton premier café !' : line}</div></div>
      <a href="#wardrobe" class="glass press scene-theme">Thème : {themeName} <span aria-hidden="true">›</span></a>
    </section>
  );
}

/** Scène Dehors : ville de nuit, gratte-ciel éclairés, Lemur-nim étonné. Aucun décor de maison. */
export function CityScene() {
  const [look] = useLook(); const customAcc = useCustomAccessory(); const myThemes = useMyThemes();
  const auto = useAutoTheme(weather.value);
  const { ctx } = useHomeContext();
  const worn = resolveLook(ctx.costume, look, myThemes, auto, false);
  const h = new Date(now.value).getHours();
  return (
    <section class="scene city-scene rise" aria-label="Scène">
      <svg class="city-sky" aria-hidden="true" viewBox="0 0 358 196" width="100%" height="196" preserveAspectRatio="xMidYMax slice">
        <g fill="#fff"><circle class="tw" cx="30" cy="22" r="1.6" /><circle class="tw" cx="82" cy="46" r="1.2" style="animation-delay:-1s" /><circle class="tw" cx="140" cy="18" r="1.8" style="animation-delay:-2s" /><circle class="tw" cx="210" cy="40" r="1.2" /><circle class="tw" cx="262" cy="16" r="1.6" style="animation-delay:-1.5s" /><circle class="tw" cx="326" cy="38" r="1.4" style="animation-delay:-.5s" /><circle class="tw" cx="300" cy="70" r="1" style="animation-delay:-2.4s" /></g>
        <path d="M0 196V132h26v-22h30v30h18V96h34v44h20v-30h28v22h24V84h32v50h22v-26h30v34h26v-20h30v44z" fill="#1A1D4D" />
        <g fill="#FFD28A"><rect x="34" y="118" width="6" height="8" rx="1.5" /><rect x="84" y="108" width="6" height="8" rx="1.5" /><rect x="100" y="120" width="6" height="8" rx="1.5" /><rect x="190" y="98" width="6" height="8" rx="1.5" /><rect x="206" y="116" width="6" height="8" rx="1.5" /><rect x="250" y="116" width="6" height="8" rx="1.5" /><rect x="300" y="122" width="6" height="8" rx="1.5" /><rect x="330" y="140" width="6" height="8" rx="1.5" /></g>
      </svg>
      <Lemur class={`bobby hero-lemur ${experimental.value.tail ? 'tail-on' : ''}`} size={128} costume={worn.costume} flag={worn.flag} custom={customAcc} />
      <div class="glass scene-bubble night"><div class="scene-who">Lemur-nim</div><div class="scene-line">{h >= 17 || h < 5 ? 'La ville s’allume. On goûte quoi ce soir ?' : 'On goûte quoi aujourd’hui ?'}</div></div>
    </section>
  );
}

const ICON_HOME = 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z';
const ICON_OUT = 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4a2 2 0 0 0 0-4';

/** Maison / Dehors : verre en haut à droite, actif en encre ; changer de mode ramène toujours à l'Accueil, car les onglets changent. */
export function ModeBar() {
  const m = homeMode.value;
  const opt = (v: 'home' | 'out', label: string, d: string) => (
    <button class={m === v ? 'on' : ''} aria-pressed={m === v} onClick={() => switchMode(v)}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>{label}
    </button>
  );
  return <div class="mode glass" role="group" aria-label="Mode">{opt('home', 'Maison', ICON_HOME)}{opt('out', 'Dehors', ICON_OUT)}</div>;
}

export function BeanRing({ bean }: { bean: Bean }) {
  const doses = bean.doseG > 0 ? Math.floor(bean.remainingG / bean.doseG) : 0;
  return (
    <div class="bean">
      <StockRing value={bean.remainingG / bean.weightG} color={bean.color}>
        <svg viewBox="0 0 80 100" width="32" height="40" aria-hidden="true"><path d="M14 8h52l4 14v68a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V22z" fill={bean.color} /><rect x="14" y="8" width="52" height="8" rx="2" fill="rgba(255,255,255,.35)" /><rect x="21" y="40" width="38" height="32" rx="6" fill="rgba(255,255,255,.95)" /></svg>
      </StockRing>
      <div class="bean-name">{bean.name.split(' ')[0]}</div>
      <div class="bean-g bold">{bean.remainingG} g{bean.doseG > 0 ? ` · ≈ ${doses} dose${doses > 1 ? 's' : ''}` : ''}</div>
    </div>
  );
}

/** Carte de stock de l'accueil : anneau, nom, grammes restants et doses estimées (seulement si la dose est connue). */
export function StockCard({ bean }: { bean: Bean }) {
  const doses = bean.doseG > 0 ? Math.floor(bean.remainingG / bean.doseG) : 0;
  const pct = Math.max(0, Math.min(1, bean.remainingG / (bean.weightG || 1)));
  return (
    <a class="card home-stock" href="#stock" aria-label={`Stock : ${Math.round(pct * 100)} pour cent`}>
      <svg width="54" height="54" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="21" fill="none" stroke="var(--s2)" stroke-width="7" /><circle cx="27" cy="27" r="21" fill="none" stroke={bean.color || 'var(--fil)'} stroke-width="7" stroke-linecap="round" stroke-dasharray={`${(pct * 132).toFixed(1)} 132`} transform="rotate(-90 27 27)" /></svg>
      <div class="grow"><div class="hd stock-name">{bean.name}</div>
        <div class="muted small" style="font-size:13px;margin-top:2px"><b style="color:var(--fil-t);font-size:15px">{bean.remainingG} g</b> restants{bean.doseG > 0 ? ` · ≈ ${doses} dose${doses > 1 ? 's' : ''} de ${bean.doseG} g` : ''}</div></div>
    </a>
  );
}

export function StockRow({ s }: { s: Syrup }) {
  return (
    <div class="card watch-card"><LemurFace mood="worry" size={36} /><span class="grow"><b>Sirop {s.name.toLowerCase()}</b><span class="small muted">{s.remainingMl} ml restants · ≈ {Math.floor(s.remainingMl / s.doseMl)} boissons</span></span></div>
  );
}
