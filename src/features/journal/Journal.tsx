import { useState } from 'preact/hooks';
import { loc } from '../../i18n';
import { db, useLive } from '../../state';
import { IdentityTile } from '../../components/IdentityTile';
import type { Cat, Entry } from '../../domain/types';
import { deleteEntry, updateEntry } from '../../db/ops';
import { Ranking } from './Ranking';
import { TASTES, buildPrompt, dialIn } from '../../domain/advice';
import { Peek } from '../../components/Peek';
import { fmtChrono } from '../../domain/chrono';
import { Segmented } from '../../components/Controls';

const CAT_COLOR: Record<Cat, string> = { latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' };
const dayLabel = (t: number) => new Date(t).toLocaleDateString(loc(), { weekday: 'long', day: 'numeric', month: 'long' });
const hour = (t: number) => new Date(t).toLocaleTimeString(loc(), { hour: 'numeric', minute: '2-digit' }).replace(':', ' h ');

/** Recherche libre : boisson, lieu, pâtisserie, note (sans accents ni casse). */
const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const matches = (e: Entry, q: string) => { const n = fold(q.trim()); return !n || fold([e.drink, e.place, e.pastry, e.note].filter(Boolean).join(' ')).includes(n); };

export function Journal({ initialDay }: { initialDay?: number }) {
  const [where, setWhere] = useState<'all' | 'home' | 'out'>('all');
  const [cat, setCat] = useState<Cat | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const [edit, setEdit] = useState<Entry | null>(null);
  const [view, setView] = useState<'journal' | 'classement'>('journal');
  const [limit, setLimit] = useState(40);
  const [q, setQ] = useState('');
  const [day, setDay] = useState<number | null>(initialDay ?? null);
  const all = useLive(() => db.entries.orderBy('at').reverse().toArray()) ?? [];
  const list = all.filter((e) => (where === 'all' || e.where === where) && (!cat || e.cat === cat) && (!day || (e.at >= day && e.at < day + 86_400_000)) && matches(e, q));
  const shown = list.slice(0, limit);
  const groups: { h: string; items: Entry[] }[] = [];
  for (const e of shown) {
    const h = dayLabel(e.at);
    const g = groups[groups.length - 1];
    if (g && g.h === h) g.items.push(e); else groups.push({ h, items: [e] });
  }
  const chip = (label: string, on: boolean, fn: () => void) => <button class="chip" aria-pressed={on} onClick={fn}>{label}</button>;

  return (
    <div class="screen scr journal">
      <div class="page-head"><div><div class="muted small">{all.length} boissons dans le carnet</div><h1>Carnet</h1></div></div>
      <div class="glass period-bar"><Segmented value={view} onChange={(v) => setView(v as 'journal' | 'classement')} options={[['journal', 'Journal'], ['classement', 'Classement']]} /></div>
      {view === 'classement' ? <Ranking /> : <>
      <div class="week-strip" role="group" aria-label="7 derniers jours">
        {Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); const t = d.getTime(); const n = all.filter((e) => !e.guest && e.at >= t && e.at < t + 86_400_000).length; return <button class={`wk-day ${day === t ? 'on' : ''}`} aria-pressed={day === t} aria-label={`${d.toLocaleDateString(loc(), { weekday: 'long', day: 'numeric' })} : ${n} boisson${n > 1 ? 's' : ''}`} onClick={() => setDay(day === t ? null : t)}><span class="tiny muted">{d.toLocaleDateString(loc(), { weekday: 'narrow' })}</span><b class="hd">{n}</b></button>; })}
      </div>
      <input class="my-input journal-search" type="search" aria-label="Rechercher dans le carnet" placeholder="Rechercher (boisson, lieu, note)" maxLength={60} value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
      <div class="hscroll scr chips">
        {chip('Tout', where === 'all' && !cat, () => { setWhere('all'); setCat(null); })}
        {chip('Maison', where === 'home', () => setWhere(where === 'home' ? 'all' : 'home'))}
        {chip('Extérieur', where === 'out', () => setWhere(where === 'out' ? 'all' : 'out'))}
        {chip('Latte', cat === 'latte', () => setCat(cat === 'latte' ? null : 'latte'))}
        {chip('Espresso', cat === 'espresso', () => setCat(cat === 'espresso' ? null : 'espresso'))}
        {chip('Filtre', cat === 'filtre', () => setCat(cat === 'filtre' ? null : 'filtre'))}
      </div>
      {groups.length > 0 && <Peek />}
      {groups.map((g) => (
        <section class="day-group">
          <div class="day-h">{g.h}</div>
          <div class="card list">
            {g.items.map((e) => {
              const isOpen = open === e.id;
              return (
                <div class="entry">
                  <button class="entry-row" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : e.id!)}>
                    <IdentityTile name={e.drink} iced={!!e.iced} color={CAT_COLOR[e.cat]} />
                    <span class="grow"><span class="hd entry-name">{e.drink}</span><span class="muted small">{e.guest ? 'Invité' : e.where === 'home' ? 'Maison' : e.place ?? 'Extérieur'}{e.pastry ? ` · + ${e.pastry.toLowerCase()}` : ''}</span></span>
                    <span class="muted small">{hour(e.at)}</span>
                  </button>
                  {isOpen && (
                    <div class="entry-detail">
                      <div class="vals">
                        {e.doseG != null && <div><span class="muted tiny">Dose</span><b class="hd">{e.doseG} g</b></div>}
                        {e.yieldG != null && <div><span class="muted tiny">Tasse</span><b class="hd">{e.yieldG} g</b></div>}
                        {e.timeS != null && <div><span class="muted tiny">Temps</span><b class="hd">{e.timeS} s</b></div>}
                        {e.totalMs != null && <div><span class="muted tiny">Total</span><b class="hd">{fmtChrono(e.totalMs)}</b></div>}
                        {(e.timings ?? []).map((t) => <div><span class="muted tiny">{t.label}</span><b class="hd">{fmtChrono(t.ms)}</b></div>)}
                        {e.pastryPrice != null && <div><span class="muted tiny">Pâtisserie</span><b class="hd">{e.pastryPrice.toFixed(2).replace('.', ',')} €</b></div>}
                        {Object.entries(e.extra ?? {}).map(([k, v]) => <div><span class="muted tiny">{k}</span><b class="hd">{v}</b></div>)}
                        {e.milkType && <div><span class="muted tiny">Lait</span><b class="hd">{e.milkType}</b></div>}
                      </div>
                      <div class="stars" style={`color:var(--${CAT_COLOR[e.cat]})`} role="group" aria-label="Note">{[1, 2, 3, 4, 5].map((n) => <button class="star" aria-label={`${n} sur 5`} aria-pressed={(e.rating ?? 0) >= n} onClick={() => db.entries.update(e.id!, { rating: e.rating === n ? undefined : n })}>{(e.rating ?? 0) >= n ? '★' : '☆'}</button>)}</div>
                      {(e.cat === 'espresso' || e.cat === 'latte') && (
                        <div class="bilan">
                          <div class="muted small">Ressenti</div>
                          <div class="hscroll scr chips">{TASTES.map((t) => { const on = !!e.taste?.includes(t); return <button class="chip" aria-pressed={on} onClick={() => db.entries.update(e.id!, { taste: on ? (e.taste ?? []).filter((x) => x !== t) : [...(e.taste ?? []), t] })}>{t}</button>; })}</div>
                          {(() => { const a = dialIn(e); return a ? <div class="advice"><b>Prochain essai : {a.change}</b><span class="muted small">{a.why} Un seul paramètre à la fois.</span></div> : null; })()}
                          <button class="btn btn-secondary small-btn" onClick={() => navigator.clipboard?.writeText(buildPrompt(e))}>Copier un prompt pour mon IA</button>
                        </div>
                      )}
                      <textarea class="note-input" aria-label="Note" placeholder="Une note sur cette boisson…" defaultValue={e.note ?? ''} onBlur={(ev) => db.entries.update(e.id!, { note: (ev.target as HTMLTextAreaElement).value.trim() || undefined })} />
                      <div class="detail-actions"><button class="btn btn-secondary small-btn" onClick={() => { localStorage.setItem('mogeum-share-id', String(e.id)); location.hash = '#studio'; }}>Partager</button><button class="btn btn-secondary small-btn" onClick={() => setEdit(edit?.id === e.id ? null : { ...e })}>Modifier</button><button class="btn btn-secondary small-btn" onClick={() => { deleteEntry(db, e.id!); setOpen(null); }}>Supprimer</button></div>
                      {edit && edit.id === e.id && <EditEntry value={edit} onSave={async (patch) => { await updateEntry(db, e.id!, patch); setEdit(null); }} onCancel={() => setEdit(null)} />}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      ))}
      {list.length === 0 && <div class="empty-note">Aucune boisson ici… sauf Lemur-nim, qui se cache.</div>}
      {list.length > limit && <button class="btn btn-secondary" style="margin:8px auto;display:flex" onClick={() => setLimit(limit + 40)}>Voir plus</button>}
      </>}
    </div>
  );
}

const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n >= 0 ? n : undefined; };
type EditKey = 'doseG' | 'yieldG' | 'timeS' | 'syrupMl' | 'price' | 'pastryPrice';

/** Modifier une boisson déjà enregistrée : le stock est rectifié d'un bloc. Les champs gardent le texte tapé (« 4, » reste « 4, »). */
function EditEntry({ value, onSave, onCancel }: { value: Entry; onSave: (patch: Partial<Entry>) => void; onCancel: () => void }) {
  const keys: EditKey[] = ['doseG', 'yieldG', 'timeS', 'syrupMl', 'price', 'pastryPrice'];
  const [txt, setTxt] = useState<Record<string, string>>(() => Object.fromEntries(keys.map((k) => [k, value[k] != null ? String(value[k]).replace('.', ',') : ''])));
  const f = (label: string, key: EditKey, unit: string) => (
    <label class="edit-field"><span class="muted tiny">{label}</span>
      <input type="text" inputMode="decimal" value={txt[key]} onInput={(ev) => setTxt({ ...txt, [key]: (ev.target as HTMLInputElement).value })} />
      <span class="muted tiny">{unit}</span></label>
  );
  const save = () => onSave(Object.fromEntries(keys.map((k) => [k, num(txt[k] ?? '')])) as Partial<Entry>);
  return (
    <div class="edit-entry">
      <div class="muted small">Le stock sera rectifié : l'ancienne quantité est rendue, la nouvelle retirée.</div>
      <div class="edit-grid">{f('Dose', 'doseG', 'g')}{f('Tasse', 'yieldG', 'g')}{f('Temps', 'timeS', 's')}{value.syrupId ? f('Sirop', 'syrupMl', 'ml') : null}{f('Prix', 'price', '€')}{value.pastry ? f('Prix ' + value.pastry.toLowerCase(), 'pastryPrice', '€') : null}</div>
      <div class="detail-actions"><button class="btn btn-secondary small-btn" onClick={onCancel}>Annuler</button><button class="btn btn-primary small-btn" onClick={save}>Enregistrer</button></div>
    </div>
  );
}
