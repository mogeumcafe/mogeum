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
import { Segmented } from '../../components/Controls';
import { LongTimers } from './LongTimers';
import { BackupReminder } from './BackupReminder';
import { BeanRing, Hero, ModeBar, StockRow, useHomeContext } from './home';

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

  return (
    <div class="screen scr today">
      <Hero empty={empty} />
      <ModeBar />
      <section class="block rise" style="animation-delay:.5s">
        {last ? (
          <div class="card pad redo">
            <div class="muted small">{whenLabel(last.at, now.value)}</div>
            <div class="redo-main"><DrinkTile iced={!!last.iced} color={COLOR[last.cat]} /><div class="grow"><div class="hd pick-name">{last.drink}</div>
              <div class="muted small">{last.doseG ? `${last.doseG} g` : ''}{last.yieldG ? ` → ${last.yieldG} g` : ''}{last.rating ? ` · ${last.rating}/5` : ''}</div></div></div>
            <div class="redo-actions">
              <button class="btn btn-primary grow" onClick={() => openAssistant({ redo: last.id })}>Refaire celle-là</button>
              <button class="btn btn-secondary grow" onClick={() => openAssistant()}>Autre chose</button>
            </div>
          </div>
        ) : (
          <div class="card pad redo">
            <div class="hd pick-name">{empty ? 'Lance ton premier café' : 'Que prépares-tu ?'}</div>
            <p class="muted small" style="margin:4px 0 10px">L’assistant t’accompagne pas à pas, ou note juste ce que tu viens de boire.</p>
            <button class="btn btn-primary" style="width:100%" onClick={() => openAssistant()}>Ouvrir l’assistant</button>
          </div>
        )}
      </section>
      {!empty && (
        <section class="block">
          <div class="block-head"><h2>Servir vite</h2><Segmented small value={guestMode ? 'guest' : 'me'} onChange={(v) => setGuestMode(v === 'guest')} options={[['guest', 'Invité'], ['me', 'Pour moi']]} /></div>
          <div class="hscroll scr chips">{QUICK_DRINKS.map((d, i) => <button class="chip" onClick={() => serve(i)}>{d.name}</button>)}</div>
          <p class="muted tiny" style="margin:4px 0 0">Une touche : dose du panier, mouture du matériel, stock décompté.{guestMode ? ' Un invité ne compte pas dans tes stats ni tes classements.' : ''}</p>
          {served && <div class="advice" role="status"><b>{served.name} servi{guestMode ? ' (invité)' : ''}</b><button class="btn btn-secondary small-btn" onClick={async () => { await deleteEntry(db, served.id); setServed(null); }}>Annuler</button></div>}
        </section>
      )}
      <section class="block">
        <div class="block-head"><h2>Mes recettes</h2><a class="muted bold" href="#recettes">Toutes ›</a></div>
        <div class="hscroll scr chips">
          {mine.slice(0, 6).map((r) => <button class="chip" onClick={() => openAssistant({ recipeId: r.id, door: 'rituel' })}>{r.name}</button>)}
          {['Chai maison', 'V60 Hoffmann', 'Cold brew'].map((n) => <button class="chip" onClick={() => openAssistant({ presetName: n, door: 'rituel' })}>{n}</button>)}
        </div>
      </section>
      {!empty && (
        <section class="block rise" style="animation-delay:.8s">
          <div class="block-head"><h2>Envie du moment</h2><span class="muted small">suggestion · {ctx.label}</span></div>
          <div class="hscroll scr">
            {ctx.picks.map((p, i) => (
              <button class="card pick suggestion" onClick={() => openAssistant({ pick: i })}>
                <DrinkTile iced={p.iced} color={p.color} />
                <span class="hd pick-name">{p.name}</span>
                <span class="muted small">{p.reason}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      <LongTimers />
      <BackupReminder />
      {!empty && (
        <>
          <section class="block rise" style="animation-delay:1.1s">
            <div class="block-head"><h2>Sachets ouverts</h2><a class="muted bold" href="#stock">Stock ›</a></div>
            <div class="sachets">{cafes.slice(0, 3).map((b) => <BeanRing bean={b} />)}</div>
          </section>
          <section class="block rise" style="animation-delay:1.2s">
            <div class="block-head"><h2>À surveiller</h2></div>
            {watchN === 0 && <div class="watch-empty"><LemurFace mood="happy" /> Rien à surveiller : Lemur-nim fait la sieste.</div>}
            {status.map((s) => (
              <div class="watch-row">
                <LemurFace mood={s.mood} class={s.mood === 'angry' ? 'shk' : ''} />
                <span class="grow"><b>{s.task.title}</b><span class="small" style={`color:${s.mood === 'angry' ? 'var(--esp-t)' : s.mood === 'happy' ? 'var(--fil-t)' : 'var(--sub)'}`}>{s.task.where} · {s.label}</span></span>
                <button class="btn btn-secondary small-btn" onClick={() => markTask(db, s.task.key, s.mood !== 'happy')}>{s.mood === 'happy' ? 'Défaire' : 'Fait'}</button>
              </div>
            ))}
            {lowSyrups.map((s) => <StockRow s={s} />)}
            {lowBeans.map((b) => <div class="watch-row"><LemurFace mood="worry" /><span class="grow"><b>{b.name}</b><span class="small muted">{b.remainingG} g · presque vide</span></span></div>)}
          </section>
          <a class="card pad week-link" href="#trends"><span class="muted">Cette semaine</span><b>{sum.total} boisson{sum.total > 1 ? 's' : ''} · {sum.gramsHome} g de grains</b><span class="muted bold">Tendances ›</span></a>
        </>
      )}
      {empty && (
        <section class="block rise" style="animation-delay:1s">
          <a class="add-row" href="#stock"><span class="add-plus">+</span><span><b>Ajoute un sachet</b><br /><span class="muted small">pour suivre ton stock, ton prix et tes doses</span></span></a>
        </section>
      )}
    </div>
  );
}
