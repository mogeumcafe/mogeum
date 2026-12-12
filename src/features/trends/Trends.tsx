import { useMemo, useState } from 'preact/hooks';
import { latteStats } from '../../domain/lattes';
import { loc } from '../../i18n';
import { db, now, useLive } from '../../state';
import { buckets, canConclude, filterEntries, shotsFor, summarize, doseCost, weeklyTotals, type Period, type WhereFilter } from '../../domain/stats';
import { Segmented } from '../../components/Controls';
import { DrinkTile } from '../../components/DrinkIcon';
import type { Cat, Entry } from '../../domain/types';

const CAT_VAR: Record<Cat, string> = { latte: 'var(--lat)', espresso: 'var(--esp)', filtre: 'var(--fil)', autre: 'var(--lil)' };
const CAT_NAME: Record<Cat, string> = { latte: 'Lattes', espresso: 'Espressos', filtre: 'Filtres', autre: 'Autres' };
const PER_LABEL: Record<Period, string> = { week: 'cette semaine', month: 'ces 30 jours', year: 'cette année' };
const hour = (t: number) => new Date(t).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ');

export function Trends() {
  const [period, setPeriod] = useState<Period>('week');
  const [where, setWhere] = useState<WhereFilter>('all');
  const [sel, setSel] = useState<number | null>(null);
  const [cat, setCat] = useState<Cat | null>(null);
  const [wk, setWk] = useState<number | null>(null);
  const [beanSel, setBeanSel] = useState<number | null>(null);
  const coffees = (useLive(() => db.beans.where('family').equals('cafe').toArray()) ?? []);
  const all = (useLive(() => db.entries.toArray()) ?? []).filter((e) => !e.guest);
  const t = now.value;
  const bs = useMemo(() => buckets(all, period, t), [all, period, Math.floor(t / 3_600_000)]);
  const filtered = filterEntries(all, { where, cat: null });
  const inPeriod = bs.flatMap((b) => b.entries).filter((e) => where === 'all' || e.where === where);
  const sum = summarize(inPeriod);
  const curIdx = sel ?? (period === 'year' ? new Date(t).getMonth() : bs.length - 1 - (period === 'week' ? 6 - ((new Date(t).getDay() + 6) % 7) : 0));
  const safeIdx = Math.min(Math.max(curIdx, 0), bs.length - 1);
  const maxV = Math.max(1, ...bs.map((b) => (where !== 'out' ? b.home : 0) + (where !== 'home' ? b.out : 0)));
  const weeks = useMemo(() => weeklyTotals(filtered, t, 8), [filtered.length, where, Math.floor(t / 3_600_000)]);
  const wsel = wk ?? 7;
  const syrupsAll = useLive(() => db.syrups.toArray()) ?? [];
  const lat = useMemo(() => latteStats(inPeriod, syrupsAll), [inPeriod.length, syrupsAll.length, period, where]);
  const catTotal = Math.max(1, sum.byCat.latte + sum.byCat.espresso + sum.byCat.filtre + sum.byCat.autre);
  const cats: Cat[] = ['latte', 'espresso', 'filtre'];
  const C = 276.46; let acc = 0;
  const list: Entry[] = (cat ? inPeriod.filter((e) => e.cat === cat) : bs[safeIdx].entries.filter((e) => where === 'all' || e.where === where)).sort((a, b) => a.at - b.at);
  const whereWord = where === 'all' ? 'boissons' : where === 'home' ? 'boissons maison' : 'boissons à l’extérieur';
  const fact = sum.total === 0 ? 'Pas encore de données pour ce filtre.' : sum.byCat.latte === 0 ? `Aucune de tes ${sum.total} ${whereWord} ${PER_LABEL[period]} n’était un latte.` : `${sum.byCat.latte} de tes ${sum.total} ${whereWord} ${PER_LABEL[period]} ${sum.byCat.latte > 1 ? 'étaient' : 'était'} des lattes.`;
  const grams = where === 'out' ? 0 : sum.gramsHome;
  const sx = (i: number) => 14 + i * (302 / 7), sy = (v: number) => 96 - (v - Math.min(...weeks.map((w) => w.total))) * (60 / Math.max(1, Math.max(...weeks.map((w) => w.total)) - Math.min(...weeks.map((w) => w.total)))) ;
  let path = `M${sx(0)} ${sy(weeks[0].total)}`;
  for (let i = 1; i < weeks.length; i++) { const mx = (sx(i - 1) + sx(i)) / 2; path += ` C${mx} ${sy(weeks[i - 1].total)} ${mx} ${sy(weeks[i].total)} ${sx(i)} ${sy(weeks[i].total)}`; }
  const bean = coffees.find((b) => b.id === beanSel) ?? coffees[0];
  const shots = bean ? shotsFor(all, bean.id!) : [];
  const allBeans = useLive(() => db.beans.toArray()) ?? [];
  const cost = doseCost(inPeriod.filter((e) => e.where === 'home'), allBeans);
  const eur = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
  const delta = wsel ? weeks[wsel].total - weeks[wsel - 1].total : 0;

  return (
    <div class="screen scr trends">
      <div class="page-head"><div><div class="muted small">Habitudes</div><h1>Tendances</h1></div></div>
      <div class="glass period-bar"><Segmented value={period} onChange={(v) => { setPeriod(v as Period); setSel(null); setCat(null); }} options={[['week', 'Semaine'], ['month', 'Mois'], ['year', 'Année']]} /></div>
      <div class="hscroll chips scr">
        {([['all', 'Tout'], ['home', 'Maison'], ['out', 'Extérieur']] as [WhereFilter, string][]).map(([v, l]) => <button class="chip" aria-pressed={where === v} onClick={() => { setWhere(v); setCat(null); }}>{l}</button>)}
      </div>

      <section class="card pad">
        <div class="trend-top">
          <div><div class="muted small">Boissons {PER_LABEL[period]}</div><div class="hd huge">{sum.total}</div></div>
          <div class="trend-side muted"><div><b>{sum.latteShare} %</b> de lattes</div><div><b>{grams >= 1000 ? `${(grams / 1000).toFixed(1).replace('.', ',')} kg` : `${grams} g`}</b> de grains maison</div></div>
        </div>
        <div class="bars" role="group" aria-label="Rythme des préparations">
          {bs.map((b, i) => {
            const h = where !== 'out' ? b.home : 0, o = where !== 'home' ? b.out : 0, k = 104 / maxV;
            return (
              <button class={`bar ${i === safeIdx && !cat ? 'sel' : ''}`} aria-label={`${b.full} : ${h + o} boissons`} onClick={() => { setSel(i); setCat(null); }}>
                {o > 0 && <span class="seg-out" style={`height:${Math.max(Math.round(o * k), 4)}px`} />}
                {h > 0 && <span class="seg-home" style={`height:${Math.max(Math.round(h * k), 4)}px;border-radius:${o ? '2px' : '5px 5px 2px 2px'}`} />}
              </button>
            );
          })}
        </div>
        <div class="bar-labels">{bs.map((b, i) => <span style={i === safeIdx && !cat ? 'color:var(--tx);font-weight:700' : ''}>{b.label}</span>)}</div>
        <div class="legend muted small"><span><i style="background:var(--lil)" />Maison</span><span><i style="background:var(--ln)" />Extérieur</span></div>
      </section>

      <section class="card pad sel-card">
        <div class="muted small">{cat ? 'Catégorie' : period === 'week' ? 'Jour' : period === 'month' ? 'Semaine' : 'Mois'}</div>
        <div class="hd sel-title">{cat ? `${CAT_NAME[cat]} ${PER_LABEL[period]}` : bs[safeIdx].full}</div>
        {list.map((e) => (
          <div class="entry-line"><DrinkTile iced={!!e.iced} color={cat ? cat === 'autre' ? 'lil' : cat === 'latte' ? 'lat' : cat === 'espresso' ? 'esp' : 'fil' : e.cat === 'latte' ? 'lat' : e.cat === 'espresso' ? 'esp' : e.cat === 'filtre' ? 'fil' : 'lil'} size={36} /><span class="grow"><b>{e.drink}</b><span class="muted small">{e.where === 'home' ? 'Maison' : e.place ?? 'Extérieur'}</span></span><span class="muted small">{period === 'week' && !cat ? hour(e.at) : new Date(e.at).toLocaleDateString(loc(), { day: 'numeric', month: 'short' })}</span></div>
        ))}
        {list.length === 0 && <div class="muted small" style="padding-top:8px">Aucune boisson sur cette période.</div>}
      </section>

      <section class="card pad">
        <h2>Répartition</h2>
        <div class="donut-row">
          <svg viewBox="0 0 120 120" width="150" height="150" style="transform:rotate(-90deg);flex:none" aria-hidden="true">
            <circle cx="60" cy="60" r="44" fill="none" stroke="var(--s2)" stroke-width="18" />
            {cats.map((c) => { const len = (C * sum.byCat[c]) / catTotal; const o = -acc; acc += len; const l = Math.max(len - 3, 0); return <circle cx="60" cy="60" r="44" fill="none" stroke={CAT_VAR[c]} stroke-width="18" stroke-dasharray={`${l} ${C - l}`} stroke-dashoffset={o} opacity={cat && cat !== c ? 0.3 : 1} onClick={() => setCat(cat === c ? null : c)} style="cursor:pointer;transition:opacity .3s" />; })}
          </svg>
          <div class="grow donut-legend">
            {cats.map((c) => <button class="legend-btn" style={cat && cat !== c ? 'opacity:.3' : ''} aria-pressed={cat === c} onClick={() => setCat(cat === c ? null : c)}><i style={`background:${CAT_VAR[c]}`} /><span class="grow">{CAT_NAME[c]}</span><b class="hd" style={`color:var(--${c === 'latte' ? 'lat' : c === 'espresso' ? 'esp' : 'fil'}-t)`}>{sum.byCat[c]}</b></button>)}
          </div>
        </div>
        <div class="fact"><span class="fact-bar" /><span>{fact}</span></div>
      </section>

      {where !== 'out' && cost.count > 0 && (
        <section class="card pad">
          <h2>Coût des grains</h2>
          <div class="trend-top"><div><div class="muted small">{PER_LABEL[period]}</div><div class="hd huge">{eur(cost.total)}</div></div><div class="trend-side muted"><div><b>{eur(cost.avg)}</b> par boisson maison</div><div>{cost.count} boisson{cost.count > 1 ? 's' : ''} avec prix connu</div></div></div>
          <p class="muted small">Matière première seulement (prix du sachet ÷ poids × dose) : hors lait, eau, énergie et machine.{cost.skipped ? ` ${cost.skipped} sans prix de sachet, non comptée${cost.skipped > 1 ? 's' : ''}.` : ''}</p>
        </section>
      )}

      {lat && (
        <section class="card pad">
          <h2>Lattes</h2>
          <div class="vals">
            <div><span class="muted tiny">Notés</span><b class="hd">{lat.count}</b></div>
            <div><span class="muted tiny">Glacés</span><b class="hd">{lat.icedShare} %</b></div>
            {lat.milk && <div><span class="muted tiny">Lait habituel</span><b class="hd">{lat.milk}</b></div>}
            {lat.syrup && <div><span class="muted tiny">Sirop habituel</span><b class="hd">{lat.syrup}</b></div>}
            {lat.lastRating && <div><span class="muted tiny">Dernière note</span><b class="hd">{lat.lastRating}/5</b></div>}
          </div>
        </section>
      )}

      <section class="card pad">
        <h2>Rythme sur 8 semaines</h2>
        <div class="muted small" style="min-height:34px;margin:2px 0 6px">Semaine {weeks[wsel].week} : {weeks[wsel].total} boissons{wsel ? (delta === 0 ? ' · autant que la semaine précédente' : ` · ${delta > 0 ? '+' : '−'}${Math.abs(delta)} par rapport à la semaine précédente`) : ''}</div>
        <svg viewBox="0 0 330 118" width="100%" height="118" style="display:block">
          <defs><linearGradient id="ta" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E6BFF" stop-opacity=".35" /><stop offset="1" stop-color="#8E6BFF" stop-opacity="0" /></linearGradient></defs>
          <path d={`${path} L${sx(7)} 110 L${sx(0)} 110 Z`} fill="url(#ta)" /><path d={path} fill="none" stroke="var(--lil)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
          {weeks.map((w, i) => <circle cx={sx(i)} cy={sy(w.total)} r={i === wsel ? 7 : 4.5} fill="var(--s)" stroke="var(--lil)" stroke-width="3" onClick={() => setWk(i)} style="cursor:pointer" role="button" aria-label={`Semaine ${w.week} : ${w.total} boissons`} />)}
        </svg>
      </section>

      {bean && (
        <section class="card pad shots">
          <h2>Comparer des shots</h2>
          <div class="muted small" style="margin:2px 0 8px">Même café, mêmes réglages de moulin : valeurs réelles.</div>
          <div class="hscroll scr chips">{coffees.map((b) => <button class="chip" aria-pressed={b.id === bean.id} onClick={() => setBeanSel(b.id!)}>{b.name}</button>)}</div>
          {shots.length === 0 ? <p class="muted small">Aucun shot maison enregistré avec ce café.</p> : (
            <table class="shot-table"><thead><tr><th>Date</th><th>Dose</th><th>Sortie</th><th>Ratio</th><th>Temps</th><th>Mouture</th></tr></thead>
              <tbody>{shots.map((x) => <tr><td>{new Date(x.at).toLocaleDateString(loc(), { day: 'numeric', month: 'short' })}</td><td>{x.doseG} g</td><td>{x.yieldG} g</td><td>1 : {String(x.ratio).replace('.', ',')}</td><td>{x.timeS != null ? x.timeS + ' s' : '—'}</td><td>{x.grind ?? '—'}</td></tr>)}</tbody></table>
          )}
          <p class="muted small">{canConclude(shots) ? 'Compare surtout le temps et le ratio d’un essai à l’autre.' : shots.length ? 'Il faut au moins 3 essais avant de tirer une conclusion.' : ''}</p>
        </section>
      )}
    </div>
  );
}
