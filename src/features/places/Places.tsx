import { useState } from 'preact/hooks';
import { loc } from '../../i18n';
import { db, prepareOpen, useLive } from '../../state';
import { buildPlaceItems, coordFor, groupPlaces, withCoord, withoutCoord, type CoordMap, type PlaceItem } from '../../domain/places';
import { LemurFace } from '../../components/Lemur';
import { useKv } from '../../db/kv';
import { project, roundCoord, type Coord } from '../../domain/map';
import { parseMapLink } from '../../domain/maplink';
import { tileView } from '../../domain/tiles';
import { Switch } from '../../components/Controls';
import { KIND_LABEL, addFav, normalizeFavs, removeFav, setFavKind, type FavPlace, type PlaceKind } from '../../domain/favplaces';
import { searchAddress } from '../../services/geosearch';
import type { GeoHit } from '../../domain/nominatim';
import { readCoords } from '../../services/weather';
import { TapMap } from './TapMap';

const fmtDate = (t: number) => new Date(t).toLocaleDateString(loc(), { day: 'numeric', month: 'long' });
const euro = (n: number) => n.toFixed(2).replace('.', ',') + ' €';
const KINDS: PlaceKind[] = ['cafe', 'roaster', 'shop'];
const KIND_PLURAL: Record<PlaceKind, string> = { cafe: 'Cafés', roaster: 'Torréfacteurs', shop: 'Boutiques' };
type Src = 'none' | 'link' | 'gps' | 'map' | 'search';

export const plansDirections = (name: string, c?: Coord) => c ? `https://maps.apple.com/?daddr=${c[0]},${c[1]}&q=${encodeURIComponent(name)}` : `https://maps.apple.com/?daddr=${encodeURIComponent(name)}`;
export const plansOpen = (name: string, c?: Coord) => c ? `https://maps.apple.com/?ll=${c[0]},${c[1]}&q=${encodeURIComponent(name)}` : `https://maps.apple.com/?q=${encodeURIComponent(name)}`;

export function Places() {
  const entries = useLive(() => db.entries.where('where').equals('out').toArray()) ?? [];
  const visited = groupPlaces(entries.filter((e) => !e.guest));
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const roasters = [...new Set(beans.map((b) => b.roaster).filter(Boolean))];
  const [open, setOpen] = useState<string | null>(null);
  const [coords, setCoords] = useKv<CoordMap>('placecoords', {});
  const [rawFavs, setFavs] = useKv<FavPlace[]>('favplaces', []);
  const favs = normalizeFavs(rawFavs);
  const [online, setOnline] = useKv<boolean>('maponline', false);
  const [search, setSearch] = useKv<boolean>('geosearch', false);
  const [kindF, setKindF] = useState<PlaceKind | 'fav' | null>(null);
  const [geoErr, setGeoErr] = useState('');
  const [mapFor, setMapFor] = useState<string | null>(null);

  const items = buildPlaceItems(visited, favs, roasters, coords);
  const rows = items.filter((p) => kindF === null || (kindF === 'fav' ? p.fav || p.visits >= 3 : p.kind === kindF));
  const placed = items.filter((p) => p.coord);
  const coordPts = Object.fromEntries(placed.map((p) => [p.key, p.coord!]));
  const tv = online ? tileView(coordPts, 330, 220) : null;
  const pts = tv ? tv.pts : project(coordPts, 330, 190);
  const H = tv ? 220 : 190;
  const byKey = new Map(items.map((p) => [p.key, p]));
  const center: Coord = placed[0]?.coord ?? (() => { const c = readCoords(); return c ? [c.lat, c.lon] as Coord : [48.8566, 2.3522] as Coord; })();

  const locate = (name: string, then?: (c: Coord) => void) => {
    setGeoErr('');
    if (!navigator.geolocation) { setGeoErr('Position indisponible sur cet appareil.'); return; }
    navigator.geolocation.getCurrentPosition((r) => { const c = roundCoord(r.coords.latitude, r.coords.longitude); if (then) then(c); else setCoords(withCoord(coords, name, c)); }, () => setGeoErr('Position refusée ou introuvable.'), { timeout: 8000 });
  };

  // --- Ajouter un lieu ---
  const [adding, setAdding] = useState(false);
  const [nm, setNm] = useState(''); const [city, setCity] = useState(''); const [kind, setKind] = useState<PlaceKind>('cafe');
  const [src, setSrc] = useState<Src>('none'); const [dc, setDc] = useState<Coord | undefined>();
  const [link, setLink] = useState(''); const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''); const [hits, setHits] = useState<GeoHit[] | null>(null); const [busy, setBusy] = useState(false);
  function fromLink() {
    const r = parseMapLink(link);
    if (!r?.name && !r?.coord) { setMsg(/goo\.gl|maps\.app/.test(link) ? 'Lien court : ouvre-le dans Maps, partage l’adresse longue, ou utilise le raccourci.' : 'Lien Plans ou Google Maps non reconnu.'); return; }
    if (r.name && !nm.trim()) setNm(r.name);
    if (r.coord) setDc(r.coord);
    setMsg(r.coord ? 'Lien lu : nom et position repris.' : 'Lien lu : nom repris, sans position.'); setLink('');
  }
  async function runSearch() {
    setBusy(true); setMsg(''); setHits(null);
    const h = await searchAddress(q);
    setBusy(false);
    if (h === null) { setMsg('Recherche indisponible (hors ligne ou service occupé).'); return; }
    setHits(h); if (!h.length) setMsg('Aucun résultat.');
  }
  const resetAdd = () => { setAdding(false); setNm(''); setCity(''); setKind('cafe'); setSrc('none'); setDc(undefined); setLink(''); setMsg(''); setQ(''); setHits(null); };
  function saveNew() {
    if (!nm.trim()) return;
    setFavs(addFav(favs, nm, city, kind));
    if (dc) setCoords(withCoord(coords, nm, dc));
    resetAdd();
  }
  const prefill = (f: FavPlace) => { setAdding(true); setNm(f.name); setCity(f.city ?? ''); setKind(f.kind ?? 'cafe'); const c = coordFor(coords, f.name); setDc(c); };
  const srcBtn = (s: Src, label: string) => <button class="chip" aria-pressed={src === s} onClick={() => { setSrc(s); setMsg(''); }}>{label}</button>;

  const detail = (p: PlaceItem) => {
    const c = p.coord;
    return (
      <div class="entry-detail">
        <div class="vals">
          <div><span class="muted tiny">Visites</span><b class="hd">{p.visits}</b></div>
          <div><span class="muted tiny">Prix moyen</span><b class="hd">{p.avgPrice != null ? euro(p.avgPrice) : '—'}</b></div>
          <div><span class="muted tiny">Ton choix</span><b class="hd">{p.usual ?? '—'}</b></div>
        </div>
        <div class="chips-wrap" role="group" aria-label="Type de lieu">
          {KINDS.map((k) => <button class="chip" aria-pressed={p.kind === k} onClick={() => setFavs(p.fav ? setFavKind(favs, p.name, k) : addFav(favs, p.name, p.city, k))}>{KIND_LABEL[k]}</button>)}
        </div>
        <div class="detail-actions" style="flex-wrap:wrap">
          <button class="btn btn-primary small-btn" onClick={() => { prepareOpen.value = { where: 'out', preset: { place: p.name } }; }}>Ajouter une visite</button>
          <a class="btn btn-secondary small-btn" href={plansDirections(p.name, c)} target="_blank" rel="noopener noreferrer">Itinéraire</a>
          <a class="btn btn-secondary small-btn" href={plansOpen(p.name, c)} target="_blank" rel="noopener noreferrer">Ouvrir dans Plans</a>
        </div>
        <div class="detail-actions" style="flex-wrap:wrap">
          <button class="btn btn-secondary small-btn" onClick={() => locate(p.name)}>{c ? 'Mettre à jour (ma position)' : 'Placer ici (ma position)'}</button>
          {online && <button class="btn btn-secondary small-btn" aria-pressed={mapFor === p.key} onClick={() => setMapFor(mapFor === p.key ? null : p.key)}>Placer sur la carte</button>}
          {c && <button class="btn btn-secondary small-btn" onClick={() => setCoords(withoutCoord(coords, p.name))}>Retirer la position</button>}
          {p.fav && <button class="btn btn-secondary small-btn" aria-label={`Retirer ${p.name} des favoris`} onClick={() => setFavs(removeFav(favs, p.name))}>Retirer des favoris</button>}
          {!p.fav && <button class="btn btn-secondary small-btn" onClick={() => setFavs(addFav(favs, p.name, undefined, p.kind))}>Ajouter aux favoris</button>}
        </div>
        {mapFor === p.key && online && <TapMap center={c ?? center} picked={c} onPick={(cc) => setCoords(withCoord(coords, p.name, cc))} />}
        {geoErr && <p class="muted small" role="status">{geoErr}</p>}
        {p.visits > 0 && p.avgPrice == null && <p class="muted small">Ajoute un prix lors de ta prochaine visite pour voir la moyenne.</p>}
      </div>
    );
  };

  return (
    <div class="screen scr places">
      <div class="page-head"><div><div class="muted small">{items.length} adresse{items.length > 1 ? 's' : ''}</div><h1>Adresses</h1></div>
        <button class="btn btn-primary small-btn" onClick={() => setAdding(!adding)} aria-expanded={adding}>Ajouter un lieu</button></div>
      {adding && (
        <div class="card pad place-add">
          <input class="my-input" aria-label="Nom du lieu" placeholder="Nom du lieu" value={nm} onInput={(e) => setNm((e.target as HTMLInputElement).value)} />
          <input class="my-input" aria-label="Ville" placeholder="Ville (facultatif)" value={city} onInput={(e) => setCity((e.target as HTMLInputElement).value)} />
          <div class="chips-wrap" role="group" aria-label="Type de lieu">{KINDS.map((k) => <button class="chip" aria-pressed={kind === k} onClick={() => setKind(k)}>{KIND_LABEL[k]}</button>)}</div>
          <div class="muted tiny">Position (facultative)</div>
          <div class="chips-wrap">
            {srcBtn('none', 'Sans position')}{srcBtn('link', 'Lien Plans')}{srcBtn('gps', 'Ma position')}
            {online && srcBtn('map', 'Sur la carte')}{search && srcBtn('search', 'Rechercher')}
          </div>
          {src === 'link' && <div class="out-row"><input aria-label="Lien Plans ou Google Maps" placeholder="Coller un lien Plans ou Google Maps" value={link} onInput={(e) => setLink((e.target as HTMLInputElement).value)} /><button class="btn btn-secondary small-btn" disabled={!link.trim()} onClick={fromLink}>Lire</button></div>}
          {src === 'gps' && <button class="btn btn-secondary small-btn" onClick={() => locate(nm, setDc)}>Utiliser ma position (arrondie à 100 m)</button>}
          {src === 'map' && online && <TapMap center={dc ?? center} picked={dc} onPick={setDc} />}
          {src === 'search' && search && (
            <div class="place-add">
              <form class="out-row" onSubmit={(e) => { e.preventDefault(); if (!busy) void runSearch(); }}>
                <input aria-label="Adresse à chercher" placeholder="Adresse ou nom de lieu" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
                <button class="btn btn-secondary small-btn" type="submit" disabled={q.trim().length < 3 || busy}>{busy ? '…' : 'Chercher'}</button>
              </form>
              <div class="muted tiny">Le texte n’est envoyé qu’au toucher de « Chercher », jamais pendant la frappe.</div>
              {hits && hits.length > 0 && <div class="hit-list">{hits.map((h) => <button class="btn btn-secondary small-btn" onClick={() => { setDc(h.coord); if (!nm.trim()) setNm(h.name); setHits(null); setMsg('Position reprise.'); }}>{h.label || h.name}</button>)}</div>}
            </div>
          )}
          {dc && <p class="muted small" role="status">Position retenue : {dc[0].toFixed(3)}, {dc[1].toFixed(3)}</p>}
          {msg && <p class="muted small" role="status">{msg}</p>}
          <div class="detail-actions"><button class="btn btn-secondary small-btn" onClick={resetAdd}>Annuler</button><button class="btn btn-primary small-btn" disabled={!nm.trim()} onClick={saveNew}>Ajouter</button></div>
        </div>
      )}
      <div class="chips-wrap" role="group" aria-label="Filtrer les lieux">
        <button class="chip" aria-pressed={kindF === null} onClick={() => setKindF(null)}>Toutes</button>
        {KINDS.map((k) => <button class="chip" aria-pressed={kindF === k} onClick={() => setKindF(kindF === k ? null : k)}>{KIND_PLURAL[k]}</button>)}
        <button class="chip" aria-pressed={kindF === 'fav'} onClick={() => setKindF(kindF === 'fav' ? null : 'fav')}>Favoris</button>
      </div>
      {Object.keys(pts).length > 0 && (
        <div class="card pad map-card">
          <svg viewBox={`0 0 330 ${H}`} width="100%" role="img" aria-label={tv ? 'Carte de tes adresses (fond OpenStreetMap)' : 'Carte schématique de tes adresses (hors ligne)'}>
            <clipPath id="mapclip"><rect width="330" height={H} rx="18" /></clipPath>
            <rect width="330" height={H} rx="18" fill="var(--s2)" />
            {tv && <g clip-path="url(#mapclip)">{tv.tiles.map((t) => <image href={t.url} x={t.px} y={t.py} width="256" height="256" />)}</g>}
            {!tv && [1, 2, 3].map((i) => <line x1={i * 82} y1="0" x2={i * 82} y2="190" stroke="var(--ln)" stroke-width="1" />)}
            {!tv && [1, 2].map((i) => <line x1="0" y1={i * 63} x2="330" y2={i * 63} stroke="var(--ln)" stroke-width="1" />)}
            {Object.entries(pts).map(([k, p]) => { const n = byKey.get(k)?.name ?? k; return <g onClick={() => setOpen(k)} style="cursor:pointer" role="button" aria-label={n}><circle cx={p.x} cy={p.y} r={open === k ? 11 : 8} fill="var(--lat)" stroke="var(--s)" stroke-width="3" /><text x={p.x} y={p.y - 14} text-anchor="middle" font-size="11" fill="var(--tx)">{n.length > 16 ? n.slice(0, 15) + '…' : n}</text></g>; })}
          </svg>
          <div class="muted tiny">{tv ? '© les contributeurs d’OpenStreetMap. Les tuiles de la zone affichée sont demandées au serveur de cartes.' : 'Carte dessinée sur l’appareil, sans fond de carte : rien n’est envoyé. Positions arrondies à 100 m.'}</div>
        </div>
      )}
      <div class="syrup-row"><span class="grow"><b>Fond de carte en ligne</b><span class="muted small">{online ? 'Actif : la zone affichée est envoyée au serveur de tuiles OpenStreetMap.' : 'Désactivé : carte dessinée sur l’appareil, rien n’est envoyé.'}</span></span><Switch checked={online} onChange={setOnline} label="Fond de carte en ligne" /></div>
      <div class="syrup-row"><span class="grow"><b>Recherche d’adresse en ligne</b><span class="muted small">{search ? 'Actif : le texte que tu valides est envoyé à OpenStreetMap Nominatim (avec l’adresse du site comme référent). Rien d’autre.' : 'Désactivé : aucune adresse n’est envoyée. Active-la pour chercher un lieu par son nom ou son adresse.'}</span></span><Switch checked={search} onChange={setSearch} label="Recherche d’adresse en ligne" /></div>
      {favs.length > 0 && (
        <section class="block">
          <div class="block-head"><h2>Mes adresses préférées</h2></div>
          <div class="chips-wrap">{favs.map((f) => <button class="chip" onClick={() => prefill(f)}>{f.name}</button>)}</div>
          <div class="muted tiny">Toucher un nom le recopie dans « Ajouter un lieu ».</div>
        </section>
      )}
      <div class="card list">
        {rows.map((p) => (
          <div class="entry">
            <button class="entry-row" aria-expanded={open === p.key} onClick={() => setOpen(open === p.key ? null : p.key)}>
              <span class="pin" aria-hidden="true">●</span>
              <span class="grow"><span class="hd entry-name">{p.name}</span><span class="kind-tag">{KIND_LABEL[p.kind]}</span>
                <span class="muted small" style="display:block">{p.visits > 0 ? `${p.visits} visite${p.visits > 1 ? 's' : ''} · dernière le ${fmtDate(p.last!)}` : (p.city ?? (p.kind === 'roaster' ? 'Torréfacteur de tes sachets' : 'Pas encore de visite'))}</span></span>
            </button>
            {open === p.key && detail(p)}
          </div>
        ))}
      </div>
      {rows.length === 0 && <div class="card pad" style="text-align:center"><LemurFace mood="ok" size={56} /><p class="muted">{items.length ? 'Aucun lieu dans ce filtre.' : 'Aucune adresse. Ajoute un lieu, ou choisis « Extérieur » dans Préparer.'}</p></div>}
    </div>
  );
}
