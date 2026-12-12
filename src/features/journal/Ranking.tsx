import { useState } from 'preact/hooks';
import { loc } from '../../i18n';
import { db, useLive } from '../../state';
import { rankBeans, rankPlaces } from '../../domain/ranking';
import { Segmented } from '../../components/Controls';

const stars = (r?: number) => (r == null ? 'pas de note' : `${'★'.repeat(Math.round(r))}${'☆'.repeat(5 - Math.round(r))} ${String(r).replace('.', ',')}`);
const day = (t?: number) => (t ? new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'short', year: 'numeric' }) : '—');

/** Classement et archives : adresses (boissons et pâtisseries regroupées) et sachets bus, avec leur note moyenne. */
export function Ranking() {
  const [tab, setTab] = useState<'places' | 'beans'>('places');
  const [open, setOpen] = useState<string | null>(null);
  const entries = useLive(() => db.entries.toArray()) ?? [];
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const places = rankPlaces(entries);
  const mine = entries.filter((e) => !e.guest);
  const bs = rankBeans(mine, beans);
  const active = bs.filter((b) => !b.archived), old = bs.filter((b) => b.archived);
  return (
    <>
      <Segmented value={tab} onChange={(v) => setTab(v as 'places' | 'beans')} options={[['places', 'Adresses'], ['beans', 'Sachets']]} />
      {tab === 'places' && (
        <div class="card list">
          {places.map((p) => (
            <div class="entry">
              <button class="entry-row" aria-expanded={open === p.place} onClick={() => setOpen(open === p.place ? null : p.place)}>
                <span class="grow"><span class="hd entry-name">{p.place}</span><span class="muted small">{p.visits} visite{p.visits > 1 ? 's' : ''} · {stars(p.avgRating)}{p.ratedCount ? ` (${p.ratedCount} note${p.ratedCount > 1 ? 's' : ''})` : ''}</span></span>
              </button>
              {open === p.place && <div class="entry-detail">{p.items.map((i) => (
                <div class="my-run"><span class="grow"><b>{i.label}</b> <span class="muted small">{i.kind === 'pastry' ? 'pâtisserie' : 'boisson'}</span></span><span class="muted small">{i.count > 1 ? `×${i.count} · ` : ''}{i.kind === 'drink' ? stars(i.avgRating) : day(i.last)}</span></div>
              ))}</div>}
            </div>
          ))}
          {places.length === 0 && <div class="empty-note">Aucune adresse notée pour l’instant.</div>}
        </div>
      )}
      {tab === 'beans' && (
        <>
          <div class="card list">
            {active.map((b) => <BeanLine b={b} />)}
            {active.length === 0 && <div class="empty-note">Aucun sachet en cours.</div>}
          </div>
          <div class="lbl">Archives ({old.length})</div>
          <div class="card list">
            {old.map((b) => <BeanLine b={b} />)}
            {old.length === 0 && <div class="empty-note">Les sachets finis ou archivés apparaissent ici.</div>}
          </div>
        </>
      )}
    </>
  );
}

function BeanLine({ b }: { b: ReturnType<typeof rankBeans>[number] }) {
  return (
    <div class="entry"><div class="entry-row"><span class="grow"><span class="hd entry-name">{b.bean.name}</span>
      <span class="muted small">{b.count} boisson{b.count > 1 ? 's' : ''} · {b.gramsUsed} g bus · {stars(b.avgRating)}{b.last ? ` · dernière le ${day(b.last)}` : ''}</span></span></div></div>
  );
}
