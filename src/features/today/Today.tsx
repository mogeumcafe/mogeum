import { useEffect, useMemo, useState } from 'preact/hooks';
import { loc } from '../../i18n';
import { db, homeMode, now, prepareOpen, setHomeMode, settings, settingsOpen, useLive, weather } from '../../state';
import { LongTimers } from './LongTimers';
import { BackupReminder } from './BackupReminder';
import { experimental } from '../../services/experimental';
import { QUICK_DRINKS, defaultBean, quickEntry } from '../../domain/prepare';
import { saveEntry, deleteEntry } from '../../db/ops';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { useLook, useCustomAccessory, useMyThemes } from '../lemur/Wardrobe';
import { country, resolveLook } from '../../domain/wardrobe';
import { zoneById } from '../../domain/geotheme';
import { groupPlaces } from '../../domain/places';
import { Segmented } from '../../components/Controls';
import { useKv } from '../../db/kv';
import type { FavPlace } from '../../domain/favplaces';
import { resolveContext } from '../../domain/context';
import { buckets, startOfWeek, summarize, DAY_MS } from '../../domain/stats';
import { taskStatus } from '../../domain/maintenance';
import { markTask } from '../../db/ops';
import { Lemur, LemurFace } from '../../components/Lemur';
import { WeatherFx } from '../../components/WeatherFx';
import { Rings, StockRing } from '../../components/Ring';
import { DrinkTile } from '../../components/DrinkIcon';
import type { Bean, Syrup } from '../../domain/types';

function useCountUp(target: number, key: unknown) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (document.documentElement.classList.contains('rm')) { setV(target); return; }
    let n = 0; setV(0);
    const id = setInterval(() => { n++; setV(Math.round(target * (1 - Math.pow(1 - n / 30, 3)))); if (n >= 30) clearInterval(id); }, 35);
    return () => clearInterval(id);
  }, [target, key]);
  return v;
}

export function Today() {
  const date = new Date(now.value);
  const { ctx, tag, greet } = useMemo(() => resolveContext(date, settings.value, weather.value), [Math.floor(now.value / 60000), settings.value, weather.value]);
  const entries = (useLive(() => db.entries.where('at').aboveOrEqual(startOfWeek(now.value)).toArray(), [Math.floor(startOfWeek(now.value) / DAY_MS)]) ?? []).filter((e) => !e.guest);
  const total = useLive(() => db.entries.count()) ?? 0;
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const tasks = useLive(() => db.tasks.toArray()) ?? [];
  const sum = summarize(entries);
  const n = useCountUp(sum.total, ctx.key);
  const lat = useCountUp(sum.byCat.latte, ctx.key), esp = useCountUp(sum.byCat.espresso, ctx.key), fil = useCountUp(sum.byCat.filtre, ctx.key);
  const grams = useCountUp(sum.gramsHome, ctx.key);
  const empty = total === 0;
  const [rawGear] = useKv<GearState>('gear', defaultGear());
  const [guestMode, setGuestModeRaw] = useState(() => { try { return localStorage.getItem('mogeum-guest') !== '0'; } catch { return true; } });
  const setGuestMode = (v: boolean) => { setGuestModeRaw(v); try { localStorage.setItem('mogeum-guest', v ? '1' : '0'); } catch { /* indisponible */ } };
  const [served, setServed] = useState<{ id: number; name: string } | null>(null);
  async function serve(i: number) {
    const g = migrateGear(rawGear); const pk = QUICK_DRINKS[i];
    const id = await saveEntry(db, quickEntry(pk, defaultBean(beans, g.baskets[g.basket]?.[0] ?? 18), settings.value.defaultMilk, g.grind.esp, g.baskets[g.basket], guestMode, Date.now()));
    setServed({ id, name: pk.name }); setTimeout(() => setServed((s) => (s?.id === id ? null : s)), 6000);
  }
  const [look] = useLook();
  const customAcc = useCustomAccessory();
  const myThemes = useMyThemes();
  const worn = resolveLook(ctx.costume, look, myThemes);
  const out = homeMode.value === 'out';
  const open = (pick?: number) => { prepareOpen.value = { pick, where: out ? 'out' : 'home' }; };
  const outEntries = useLive(() => db.entries.where('where').equals('out').reverse().sortBy('at')) ?? [];
  const places = groupPlaces(outEntries.filter((e) => !e.guest));
  const [favs] = useKv<FavPlace[]>('favplaces', []);

  const cafes = beans.filter((b) => b.family === 'cafe' && !b.archived && b.remainingG > 0).sort((a, b) => b.remainingG - a.remainingG);
  const status = tasks.map((t) => taskStatus(t, now.value)).filter((s) => s.mood !== 'ok');
  const lowSyrups = syrups.filter((s) => s.remainingMl <= s.doseMl * 6);
  const lowBeans = cafes.filter((b) => b.doseG > 0 && b.remainingG <= b.doseG * 2);
  const nothing = status.length + lowSyrups.length + lowBeans.length === 0;
  const light = ctx.light, dark = ctx.dark;
  const share = (c: number) => (sum.total ? c / sum.total : 0);

  return (
    <div class="screen scr today">
      <section class="hero" style={`--l1:${light[0]};--l2:${light[1]};--d1:${dark[0]};--d2:${dark[1]}`}>
        <WeatherFx fx={ctx.fx} />
        <div class="hero-head rise" style="animation-delay:.05s">
          <div><div class="hero-date">{date.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'short' })}</div><h1 class="hero-greet">{empty ? 'Bienvenue' : greet}</h1></div>
          {!empty && <div class="glass pill-tag">{tag}</div>}
          <button class="glass icon-glass" aria-label="Réglages" onClick={() => (settingsOpen.value = true)}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></svg>
          </button>
        </div>
        <Lemur class={`bobby hero-lemur ${experimental.value.tail ? 'tail-on' : ''}`} size={214} costume={worn.costume} flag={worn.flag} custom={customAcc} />
        <div class="hero-bubble rise" style="animation-delay:.9s"><span class="glass">{empty ? 'Je suis Lemur-nim. Prépare ton premier latte !' : (!ctx.costume.some((c) => c !== 'gat') && (zoneById(look.geo, myThemes) ?? country(look.country))?.line) || ctx.bubble}</span></div>
      </section>

      <div class="mode-bar glass"><Segmented value={homeMode.value} onChange={(v) => setHomeMode(v as 'home' | 'out')} options={[['home', 'Maison'], ['out', 'Dehors']]} /></div>
      <section class="prep-zone rise" style={`animation-delay:.6s;${out ? 'display:none' : ''}`}>
        <button class="btn btn-primary btn-lg cta" style="width:100%" onClick={() => open()}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 9h12v4a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H16.5M9 3c0 1.5 1.5 1.5 1.5 3M13 3c0 1.5 1.5 1.5 1.5 3" /></svg>
          {empty ? 'Préparer mon premier latte' : 'Préparer'}
        </button>
      </section>
      {!out && !empty && (
        <section class="block">
          <div class="block-head"><h2>Servir vite</h2><Segmented small value={guestMode ? 'guest' : 'me'} onChange={(v) => setGuestMode(v === 'guest')} options={[['guest', 'Invité'], ['me', 'Pour moi']]} /></div>
          <div class="hscroll scr chips">{QUICK_DRINKS.map((d, i) => <button class="chip" onClick={() => serve(i)}>{d.name}</button>)}</div>
          <p class="muted tiny" style="margin:4px 0 0">Une touche : dose du panier, mouture du matériel, stock décompté.{guestMode ? ' Un invité ne compte pas dans tes stats ni tes classements.' : ''}</p>
          {served && <div class="advice" role="status"><b>{served.name} servi{guestMode ? ' (invité)' : ''}</b><button class="btn btn-secondary small-btn" onClick={async () => { await deleteEntry(db, served.id); setServed(null); }}>Annuler</button></div>}
        </section>
      )}
      {out && !empty && (
        <>
          <section class="prep-zone rise">
            <button class="btn btn-primary btn-lg cta" style="width:100%" onClick={() => open()}>Noter vite</button>
            <p class="muted small" style="margin:8px 4px 0">Lieu, boisson, prix, pâtisserie : en quelques touches.</p>
          </section>
          <section class="block">
            <div class="block-head"><h2>Découvertes récentes</h2><a class="muted bold" href="#places">Adresses ›</a></div>
            {outEntries.length === 0 && <div class="watch-empty"><LemurFace mood="ok" /> Rien noté dehors pour l’instant.</div>}
            {outEntries.slice(0, 5).map((e) => (
              <div class="watch-row"><LemurFace mood="happy" /><span class="grow"><b>{e.drink}</b><span class="small muted">{e.place ?? 'Dehors'}{e.price != null ? ` · ${e.price.toFixed(2).replace('.', ',')} €` : ''}{e.pastry ? ` · + ${e.pastry.toLowerCase()}` : ''}</span></span></div>
            ))}
          </section>
          {favs.length > 0 && (
            <section class="block">
              <div class="block-head"><h2>Adresses préférées</h2><a class="muted bold" href="#places">Voir ›</a></div>
              <div class="hscroll scr chips">{favs.map((x) => <button class="chip" onClick={() => { prepareOpen.value = { where: 'out' }; }}>{x.name}</button>)}</div>
            </section>
          )}
          {places.length > 0 && (
            <section class="block">
              <div class="block-head"><h2>Lieux favoris</h2></div>
              <div class="hscroll scr chips">{places.slice(0, 6).map((p) => <button class="chip" onClick={() => { location.hash = '#places'; }}>{p.name} · {p.visits}</button>)}</div>
            </section>
          )}
        </>
      )}
      <LongTimers />
      <BackupReminder />
      {out && empty && <div class="watch-empty"><LemurFace mood="ok" /> Ajoute d’abord un premier café pour commencer ton carnet.</div>}

      {!empty && !out && (
        <>
          <section class="block rise" style="animation-delay:.8s">
            <div class="block-head"><h2>Suggestions du moment</h2><span class="muted">{ctx.label}</span></div>
            <div class="hscroll scr">
              {ctx.picks.map((p, i) => (
                <button class="card pick" onClick={() => open(i)}>
                  <DrinkTile iced={p.iced} color={p.color} />
                  <span class="hd pick-name">{p.name}</span>
                  <span class="muted small">{p.reason}</span>
                </button>
              ))}
            </div>
          </section>

          <section class="block rise" style="animation-delay:1s">
            <div class="block-head"><h2>Cette semaine</h2><span><a class="muted bold" href="#wrapped">Ton mois ›</a> <a class="muted bold" href="#trends" style="margin-left:10px">Tendances ›</a></span></div>
            <div class="week">
              <Rings rings={[{ value: share(sum.byCat.latte), color: 'var(--lat)', r: 50 }, { value: share(sum.byCat.espresso), color: 'var(--esp)', r: 37 }, { value: share(sum.byCat.filtre), color: 'var(--fil)', r: 24 }]} />
              <div class="week-nums">
                <div><div class="hd big">{n}</div><div class="muted small">boissons · {grams} g de grains maison</div></div>
                <div class="row"><span class="muted">Latte</span><b style="color:var(--lat-t)">{lat}</b></div>
                <div class="row"><span class="muted">Espresso</span><b style="color:var(--esp-t)">{esp}</b></div>
                <div class="row"><span class="muted">Filtre</span><b style="color:var(--fil-t)">{fil}</b></div>
              </div>
            </div>
          </section>

          <section class="block rise" style="animation-delay:1.1s">
            <div class="block-head"><h2>Sachets ouverts</h2><a class="muted bold" href="#stock">Stock ›</a></div>
            <div class="sachets">
              {cafes.slice(0, 3).map((b) => <BeanRing bean={b} />)}
            </div>
          </section>

          <section class="block rise" style="animation-delay:1.2s">
            <div class="block-head"><h2>À surveiller</h2></div>
            {nothing && <div class="watch-empty"><LemurFace mood="happy" /> Rien à surveiller : Lemur-nim fait la sieste.</div>}
            {status.map((s) => (
              <div class="watch-row">
                <LemurFace mood={s.mood} class={s.mood === 'angry' ? 'shk' : ''} />
                <span class="grow"><b>{s.task.title}</b><span class="small" style={`color:${s.mood === 'angry' ? 'var(--esp-t)' : s.mood === 'happy' ? 'var(--fil-t)' : 'var(--sub)'}`}>{s.task.where} · {s.label}</span></span>
                <button class="btn btn-secondary small-btn" onClick={() => markTask(db, s.task.key, s.mood !== 'happy')}>{s.mood === 'happy' ? 'Défaire' : 'Fait'}</button>
              </div>
            ))}
            {lowSyrups.map((s) => <StockRow s={s} />)}
            {lowBeans.map((b) => (
              <div class="watch-row"><LemurFace mood="worry" /><span class="grow"><b>{b.name}</b><span class="small muted">{b.remainingG} g · presque vide</span></span></div>
            ))}
          </section>
        </>
      )}
      {empty && (
        <section class="block rise" style="animation-delay:1s">
          <div class="add-row"><span class="add-plus">+</span><span><b>Ajoute un sachet</b><br /><span class="muted small">pour suivre ton stock, ton prix et tes doses</span></span></div>
          <div class="watch-empty"><LemurFace mood="ok" /> Rien à surveiller : Lemur-nim fait la sieste.</div>
        </section>
      )}
    </div>
  );
}

function BeanRing({ bean }: { bean: Bean }) {
  const doses = bean.doseG > 0 ? Math.floor(bean.remainingG / bean.doseG) : 0;
  return (
    <div class="bean">
      <StockRing value={bean.remainingG / bean.weightG} color={bean.color}>
        <svg viewBox="0 0 80 100" width="32" height="40" aria-hidden="true"><path d="M14 8h52l4 14v68a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V22z" fill={bean.color} /><rect x="14" y="8" width="52" height="8" rx="2" fill="rgba(255,255,255,.35)" /><rect x="21" y="40" width="38" height="32" rx="6" fill="rgba(255,255,255,.95)" /></svg>
      </StockRing>
      <div class="bean-name">{bean.name.split(' ')[0]}</div>
      <div class="bean-g bold">{bean.remainingG} g · ≈ {doses} dose{doses > 1 ? 's' : ''}</div>
    </div>
  );
}

function StockRow({ s }: { s: Syrup }) {
  return (
    <div class="watch-row"><LemurFace mood="worry" /><span class="grow"><b>Sirop {s.name.toLowerCase()}</b><span class="small muted">{s.remainingMl} ml restants · ≈ {Math.floor(s.remainingMl / s.doseMl)} boissons</span></span></div>
  );
}
