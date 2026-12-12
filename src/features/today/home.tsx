import { useMemo } from 'preact/hooks';
import { loc } from '../../i18n';
import { homeMode, now, settings, settingsOpen, switchMode, weather } from '../../state';
import { experimental } from '../../services/experimental';
import { resolveContext } from '../../domain/context';
import { country, resolveLook } from '../../domain/wardrobe';
import { zoneById } from '../../domain/geotheme';
import { useAutoTheme, useLook, useCustomAccessory, useMyThemes } from '../lemur/Wardrobe';
import { Segmented } from '../../components/Controls';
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

/** Scène : Lemur-nim sur fond vivant. Dehors, le décor est une ville et Lemur-nim plus petit : on voit tout de suite dans quel mode on est. */
export function Hero({ empty }: { empty: boolean }) {
  const { date, ctx, tag, greet } = useHomeContext();
  const out = homeMode.value === 'out';
  const [look] = useLook(); const customAcc = useCustomAccessory(); const myThemes = useMyThemes();
  const auto = useAutoTheme(weather.value);
  const worn = resolveLook(ctx.costume, look, myThemes, auto, !['ete', 'canicule', 'pluie', 'neige', 'hiver', 'printemps', 'automne'].includes(ctx.key) && !/^(matin|midi|soir|nuit|aprem)/.test(ctx.key));
  const light = out ? ['#CFE0F5', '#F6DDD0'] : ctx.light, dark = out ? ['#1C2433', '#2B2232'] : ctx.dark;
  const line = (!ctx.costume.some((c) => c !== 'gat') && (zoneById(look.geo, myThemes) ?? auto ?? country(look.country))?.line) || ctx.bubble;
  return (
    <section class={`hero ${out ? 'city' : ''}`} style={`--l1:${light[0]};--l2:${light[1]};--d1:${dark[0]};--d2:${dark[1]}`}>
      {!out && <WeatherFx fx={ctx.fx} />}
      {out && <svg class="skyline" viewBox="0 0 390 90" preserveAspectRatio="none" aria-hidden="true"><path d="M0 90V58h22V40h18v18h14V26h20v32h16V46h24V30h18v28h20V44h22v14h16V20h22v38h18V48h26V34h20v24h22V50h22v40z" /></svg>}
      <div class="hero-head rise" style="animation-delay:.05s">
        <div><div class="hero-date">{date.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'short' })}</div><h1 class="hero-greet">{out ? 'Dehors' : empty ? 'Bienvenue' : greet}</h1></div>
        {!empty && !out && <div class="glass pill-tag">{tag}</div>}
        <button class="glass icon-glass" aria-label="Réglages" onClick={() => (settingsOpen.value = true)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
        </button>
      </div>
      <Lemur class={`bobby hero-lemur ${out ? 'small' : ''} ${experimental.value.tail ? 'tail-on' : ''}`} size={out ? 150 : 214} costume={worn.costume} flag={worn.flag} custom={customAcc} />
      <div class="hero-bubble rise" style="animation-delay:.9s"><span class="glass">{empty && !out ? 'Je suis Lemur-nim. Lance ton premier café !' : out ? 'On goûte quoi aujourd’hui ?' : line}</span></div>
    </section>
  );
}

/** Maison / Dehors : changer de mode ramène toujours à l'Accueil, car les onglets changent. */
export function ModeBar() {
  return <div class="mode-bar glass"><Segmented value={homeMode.value} onChange={(v) => switchMode(v as 'home' | 'out')} options={[['home', 'Maison'], ['out', 'Dehors']]} /></div>;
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

export function StockRow({ s }: { s: Syrup }) {
  return (
    <div class="watch-row"><LemurFace mood="worry" /><span class="grow"><b>Sirop {s.name.toLowerCase()}</b><span class="small muted">{s.remainingMl} ml restants · ≈ {Math.floor(s.remainingMl / s.doseMl)} boissons</span></span></div>
  );
}
