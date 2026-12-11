import { useState } from 'preact/hooks';
import { db, useLive } from '../../state';
import { groupPlaces } from '../../domain/places';
import { LemurFace } from '../../components/Lemur';

const fmtDate = (t: number) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

export function Places() {
  const entries = useLive(() => db.entries.where('where').equals('out').toArray()) ?? [];
  const places = groupPlaces(entries);
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const roasters = [...new Set(beans.map((b) => b.roaster).filter(Boolean))];
  const [open, setOpen] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const rows = places.filter((p) => !fav || p.visits >= 3);
  return (
    <div class="screen scr places">
      <div class="page-head"><div><div class="muted small">{places.length} adresse{places.length > 1 ? 's' : ''}</div><h1>Adresses</h1></div></div>
      <div class="hscroll scr chips">
        <button class="chip" aria-pressed={!fav} onClick={() => setFav(false)}>Toutes</button>
        <button class="chip" aria-pressed={fav} onClick={() => setFav(true)}>Favoris (3 visites et +)</button>
      </div>
      <div class="card list">
        {rows.map((p) => (
          <div class="entry">
            <button class="entry-row" aria-expanded={open === p.name} onClick={() => setOpen(open === p.name ? null : p.name)}>
              <span class="pin" aria-hidden="true">●</span>
              <span class="grow"><span class="hd entry-name">{p.name}</span><span class="muted small">{p.visits} visite{p.visits > 1 ? 's' : ''} · dernière le {fmtDate(p.last)}</span></span>
            </button>
            {open === p.name && (
              <div class="entry-detail">
                <div class="vals">
                  <div><span class="muted tiny">Visites</span><b class="hd">{p.visits}</b></div>
                  <div><span class="muted tiny">Prix moyen</span><b class="hd">{p.avgPrice != null ? euro(p.avgPrice) : '—'}</b></div>
                  <div><span class="muted tiny">Ton choix</span><b class="hd">{p.usual}</b></div>
                </div>
                <a class="btn btn-secondary small-btn" href={`https://maps.apple.com/?q=${encodeURIComponent(p.name)}`} target="_blank" rel="noopener noreferrer">Ouvrir dans Plans</a>
                {p.avgPrice == null && <p class="muted small">Ajoute un prix lors de ta prochaine visite pour voir la moyenne.</p>}
              </div>
            )}
          </div>
        ))}
      </div>
      {rows.length === 0 && <div class="card pad" style="text-align:center"><LemurFace mood="ok" size={70} /><p class="muted">{places.length ? 'Aucun favori pour l’instant.' : 'Aucune adresse. Choisis « Extérieur » dans Préparer pour en ajouter.'}</p></div>}
      {roasters.length > 0 && <><div class="lbl">Torréfacteurs de tes sachets</div><div class="hscroll scr chips">{roasters.map((r) => <span class="chip">{r}</span>)}</div></>}
    </div>
  );
}
