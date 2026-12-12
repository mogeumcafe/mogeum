import { useState } from 'preact/hooks';
import { db, now, openAssistant, settings, useLive } from '../../state';
import { useKv } from '../../db/kv';
import { QUICK_DRINKS, defaultBean, quickEntry } from '../../domain/prepare';
import { saveEntry, deleteEntry, markTask } from '../../db/ops';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { taskStatus } from '../../domain/maintenance';
import { lastHomeEntry, whenLabel } from '../../domain/home';
import { startOfWeek, summarize, DAY_MS } from '../../domain/stats';
import type { MyRecipe } from '../../domain/myrecipes';
import { DrinkTile } from '../../components/DrinkIcon';
import { LemurFace } from '../../components/Lemur';
import type { Pick } from '../../domain/contexts';
import type { Entry } from '../../domain/types';
import { Segmented } from '../../components/Controls';
import { LongTimers } from './LongTimers';
import { BackupReminder } from './BackupReminder';
import { HomeHead, ModeBar, Scene, SettingsButton, StockCard, StockRow, useHomeContext } from './home';

const COLOR = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' } as const;

/** Maison : « je me fais quoi ? ». L'assistant reste une porte parmi d'autres ; les suggestions sont des suggestions, jamais la boisson par défaut. */
export function HomeMaison() {
  const { ctx } = useHomeContext();
  const total = useLive(() => db.entries.count()) ?? 0;
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const tasks = useLive(() => db.tasks.toArray()) ?? [];
  const homeEntries = useLive(() => db.entries.where('where').equals('home').reverse().limit(30).sortBy('at')) ?? [];
  const week = (useLive(() => db.entries.where('at').aboveOrEqual(startOfWeek(now.value)).toArray(), [Math.floor(startOfWeek(now.value) / DAY_MS)]) ?? []).filter((e) => !e.guest);
  const sum = summarize(week);
  const [rawGear] = useKv<GearState>('gear', defaultGear());
  const [mine] = useKv<MyRecipe[]>('myrecipes', []);
  const [guestMode, setGuestModeRaw] = useState(() => { try { return localStorage.getItem('mogeum-guest') !== '0'; } catch { return true; } });
  const setGuestMode = (v: boolean) => { setGuestModeRaw(v); try { localStorage.setItem('mogeum-guest', v ? '1' : '0'); } catch { /* indisponible */ } };
  const [served, setServed] = useState<{ id: number; name: string } | null>(null);
  async function serve(i: number) {
    const g = migrateGear(rawGear); const pk = QUICK_DRINKS[i];
    const id = await saveEntry(db, quickEntry(pk, defaultBean(beans, g.baskets[g.basket]?.[0] ?? 18), settings.value.defaultMilk, g.grind.esp, g.baskets[g.basket], guestMode, Date.now()));
    setServed({ id, name: pk.name }); setTimeout(() => setServed((s) => (s?.id === id ? null : s)), 6000);
  }
  const last = lastHomeEntry(homeEntries);
  const empty = total === 0;
  const cafes = beans.filter((b) => b.family === 'cafe' && !b.archived && b.remainingG > 0).sort((a, b) => b.remainingG - a.remainingG);
  const status = tasks.map((t) => taskStatus(t, now.value)).filter((s) => s.mood !== 'ok');
  const lowSyrups = syrups.filter((s) => s.remainingMl <= s.doseMl * 6);
  const lowBeans = cafes.filter((b) => b.doseG > 0 && b.remainingG <= b.doseG * 2);
  const watchN = status.length + lowSyrups.length + lowBeans.length;

  const presence = settings.value.presence;
  const toPick = (e: Entry): Pick => ({ name: e.drink, reason: '', iced: !!e.iced, color: COLOR[e.cat], cat: e.cat });
  const others = homeEntries.filter((e) => !e.guest && last && e.drink !== last.drink).sort((x, y) => y.at - x.at).filter((e, i, arr) => arr.findIndex((z) => z.drink === e.drink) === i).slice(0, 2);
  const presets = [{ n: 'Chai maison', line: 'Chai · recette', c: 'lil' }, { n: 'V60 Hoffmann', line: 'Filtre · versements', c: 'fil' }, { n: 'Cold brew', line: 'Infusion à froid', c: 'ice' }];
  const catColor: Record<string, string> = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' };
  const tint: Record<string, string> = { lat: 'var(--lat-t)', fil: 'var(--fil-t)', esp: 'var(--esp-t)' };

  return (
    <div class="screen scr today home-v3">
      <ModeBar />
      <SettingsButton />
      <HomeHead title={empty ? 'Bienvenue' : 'Je me fais quoi ?'} />
      <Scene empty={empty} />
      <section class="rise" style="animation-delay:.3s">
        {last ? (
          <div class="card redo">
            <div class="redo-when">{whenLabel(last.at, now.value)}</div>
            <div class="redo-main"><DrinkTile iced={!!last.iced} color={COLOR[last.cat]} size={58} /><div class="grow"><div class="hd redo-name">{last.drink}</div>
              <div class="muted redo-det">{[last.doseG ? `${last.doseG} g${last.yieldG ? ` → ${last.yieldG} g` : ''}` : '', last.rating ? `${last.rating} sur 5` : ''].filter(Boolean).join(' · ')}</div></div></div>
            <div class="redo-actions">
              <button class="redo-main-btn press" onClick={() => openAssistant({ redo: last.id })}>Refaire celle-là</button>
              <button class="redo-alt press" onClick={() => openAssistant()}>Autre chose</button>
            </div>
            {others.length > 0 && <div class="redo-chips">{others.map((e) => <button class="chip" onClick={() => openAssistant({ pickObj: toPick(e) })}><span class="dot" style={`background:var(--${catColor[e.cat]})`} />{e.drink}</button>)}</div>}
          </div>
        ) : (
          <div class="card redo">
            <div class="hd redo-name">{empty ? 'Lance ton premier café' : 'Que prépares-tu ?'}</div>
            <p class="muted small" style="margin:0">L’assistant t’accompagne pas à pas, ou note juste ce que tu viens de boire.</p>
            <button class="redo-main-btn press" onClick={() => openAssistant()}>Ouvrir l’assistant</button>
          </div>
        )}
      </section>
      <section class="block3">
        <div class="block3-head"><span class="blabel">Mes recettes favorites</span>{presence !== 'sobre' && <span class="wink" aria-hidden="true"><LemurFace mood="happy" size={38} /></span>}<a class="muted bold toutes" href="#recettes">Toutes ›</a></div>
        <div class="hscroll scr fav-row">
          {mine.slice(0, 6).map((r) => <button class="card fav" style={`border-top-color:var(--${catColor[r.cat ?? 'autre']})`} onClick={() => openAssistant({ recipeId: r.id, door: 'rituel' })}><span class="hd fav-name">{r.name}</span><span class="fav-det">Ma recette · {r.steps.length} étape{r.steps.length > 1 ? 's' : ''}</span><span class="fav-ok" style={`color:${tint[catColor[r.cat ?? 'autre']] ?? 'var(--sub)'}`}>Prêt</span></button>)}
          {presets.map((x) => <button class="card fav" style={`border-top-color:var(--${x.c})`} onClick={() => openAssistant({ presetName: x.n, door: 'rituel' })}><span class="hd fav-name">{x.n}</span><span class="fav-det">{x.line}</span><span class="fav-ok" style={`color:${tint[x.c] ?? 'var(--sub)'}`}>Prêt</span></button>)}
        </div>
      </section>
      {!empty && (
        <section class="envie rise" style="animation-delay:.8s">
          {presence === 'farceur' && <svg class="envie-tail" aria-hidden="true" width="16" height="44" viewBox="0 0 16 44"><rect x="2" y="0" width="12" height="42" rx="6" fill="#F6EEE2" /><rect x="2" y="6" width="12" height="7" fill="#3B3247" /><rect x="2" y="19" width="12" height="7" fill="#3B3247" /><rect x="2" y="32" width="12" height="10" rx="5" fill="#3B3247" /></svg>}
          <div class="envie-head"><span class="blabel">Envie du moment</span><span class="envie-tag">suggestion</span></div>
          <div class="envie-chips">
            {ctx.picks.map((p, i) => <button class="chip envie-chip" title={p.reason} onClick={() => openAssistant({ pick: i })}>{p.name}</button>)}
          </div>
        </section>
      )}
      {!empty && (
        <section class="block3">
          <div class="block3-head"><span class="blabel">Servir vite</span><span class="grow" /><Segmented small value={guestMode ? 'guest' : 'me'} onChange={(v) => setGuestMode(v === 'guest')} options={[['guest', 'Invité'], ['me', 'Pour moi']]} /></div>
          <div class="hscroll scr chips">{QUICK_DRINKS.map((d, i) => <button class="chip" onClick={() => serve(i)}>{d.name}</button>)}</div>
          <p class="muted tiny" style="margin:4px 0 0">Une touche : dose du panier, mouture du matériel, stock décompté.{guestMode ? ' Un invité ne compte pas dans tes stats ni tes classements.' : ''}</p>
          {served && <div class="advice" role="status"><b>{served.name} servi{guestMode ? ' (invité)' : ''}</b><button class="btn btn-secondary small-btn" onClick={async () => { await deleteEntry(db, served.id); setServed(null); }}>Annuler</button></div>}
        </section>
      )}
      <a class="scan-btn press" href="#stock">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" /></svg>
        Scanner un paquet
      </a>
      <div class="v3-pad"><LongTimers /><BackupReminder /></div>
      {!empty && (
        <>
          {cafes.slice(0, 2).map((b) => <StockCard bean={b} />)}
          {status.map((s) => (
            <div class="card watch-card">
              <LemurFace mood={s.mood} size={36} class={s.mood === 'angry' ? 'shk' : ''} />
              <span class="grow"><b>{s.task.title}</b><span class="small" style={`color:${s.mood === 'angry' ? 'var(--esp-t)' : s.mood === 'happy' ? 'var(--fil-t)' : 'var(--sub)'}`}>{s.task.where} · {s.label}</span></span>
              <button class="btn btn-secondary small-btn" onClick={() => markTask(db, s.task.key, s.mood !== 'happy')}>{s.mood === 'happy' ? 'Défaire' : 'Fait'}</button>
            </div>
          ))}
          {lowSyrups.map((s) => <StockRow s={s} />)}
          {lowBeans.map((b) => <div class="card watch-card"><LemurFace mood="worry" size={36} /><span class="grow"><b>{b.name}</b><span class="small muted">{b.remainingG} g · presque vide</span></span></div>)}
          {watchN === 0 && <div class="card watch-card"><LemurFace mood="happy" size={36} /><span class="grow"><b>Rien à surveiller</b><span class="small muted">Lemur-nim fait la sieste.</span></span></div>}
          <a class="week-link press" href="#trends"><span class="muted">Cette semaine</span><b>{sum.total} boisson{sum.total > 1 ? 's' : ''} · {sum.gramsHome} g de grains</b><span class="week-go">Tendances <span aria-hidden="true">›</span></span></a>
        </>
      )}
      {empty && (
        <section class="block3 rise" style="animation-delay:1s">
          <a class="add-row" href="#stock"><span class="add-plus">+</span><span><b>Ajoute un sachet</b><br /><span class="muted small">pour suivre ton stock, ton prix et tes doses</span></span></a>
        </section>
      )}
    </div>
  );
}
