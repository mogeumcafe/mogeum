import { useState } from 'preact/hooks';
import { loc } from '../../i18n';
import { db, prepareOpen, useLive } from '../../state';
import { buildPlaceItems, coordFor, groupPlaces, withCoord, withoutCoord, type CoordMap, type PlaceItem } from '../../domain/places';
import { LemurFace } from '../../components/Lemur';
import { useKv } from '../../db/kv';
import { project, roundCoord, type Coord } from '../../domain/map';
import { parseMapLink } from '../../domain/maplink';
import { tileView } from '../../domain/tiles';
import { Sheet, Switch } from '../../components/Controls';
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
  const [toast, setToast] = useState('');

  const items = buildPlaceItems(visited, favs, roasters, coords);
  const rows = items.filter((p) => kindF === null || (kindF === 'fav' ? p.fav || p.visits >= 3 : p.kind === kindF));
  const placed = items.filter((p) => p.coord);
  const coordPts = Object.fromEntries(placed.map((p) => [p.key, p.coord!]));
  const tv = online ? tileView(coordPts, 330, 220) : null;
  const pts = tv ? tv.pts : project(coordPts, 330, 220);
  const H = 220;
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
  const [src, setSrc] = useState<Src>('map'); const [dc, setDc] = useState<Coord | undefined>();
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
  const resetAdd = () => { setAdding(false); setNm(''); setCity(''); setKind('cafe'); setSrc('map'); setDc(undefined); setLink(''); setMsg(''); setQ(''); setHits(null); };
  function saveNew() {
    if (!nm.trim()) return;
    setFavs(addFav(favs, nm, city, kind));
    if (dc) setCoords(withCoord(coords, nm, dc));
    resetAdd();
  }
  const prefill = (f: FavPlace) => { setAdding(true); setNm(f.name); setCity(f.city ?? ''); setKind(f.kind ?? 'cafe'); const c = coordFor(coords, f.name); setDc(c); };
  
  const detail = (p: PlaceItem) => {
    const c = p.coord;
    return (
      <div class="entry-detail pl-detail">
        <div class="vals">
          <div><span class="muted tiny">Visites</span><b class="hd">{p.visits}</b></div>
          <div><span class="muted tiny">Prix moyen</span><b class="hd">{p.avgPrice != null ? euro(p.avgPrice) : '—'}</b></div>
          <div><span class="muted tiny">Ton choix</span><b class="hd">{p.usual ?? '—'}</b></div>
        </div>
        <div class="chips-wrap" role="group" aria-label="Type de lieu">
          {KINDS.map((k) => <button class="chip" aria-pressed={p.kind === k} onClick={() => setFavs(p.fav ? setFavKind(favs, p.name, k) : addFav(favs, p.name, p.city, k))}>{KIND_LABEL[k]}</button>)}
        </div>
        <div class="detail-actions" style="flex-wrap:wrap">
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

  const COL: Record<PlaceKind, string> = { cafe: 'var(--lat)', roaster: 'var(--esp)', shop: 'var(--ice)' };
  const visitsTxt = (n: number) => (n === 0 ? 'aucune visite' : n === 1 ? '1 visite' : `${n} visites`);
  const count = (k: PlaceKind | null) => (k === null ? items.length : items.filter((p) => p.kind === k).length);
  const Pin = ({ x, y, c, sel, name, dashed, onClick }: { x: number; y: number; c: string; sel?: boolean; name: string; dashed?: boolean; onClick?: () => void }) => {
    const k = sel ? 1.2 : 0.95;
    return (
      <g role="button" tabIndex={0} aria-label={name} style="cursor:pointer" onClick={onClick} onKeyDown={(e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') onClick?.(); }}>
        <circle cx={x} cy={y - 16} r="22" fill="transparent" />
        <g transform={`translate(${x - 16 * k} ${y - 39 * k}) scale(${k})`} style="filter:drop-shadow(0 3px 3px rgba(0,0,0,.28))">
          <path d="M16 39C16 39 3 25 3 15a13 13 0 0 1 26 0c0 10-13 24-13 24z" fill={c} stroke="#fff" stroke-width="2.4" stroke-dasharray={dashed ? '4 3' : '0'} /><circle cx="16" cy="15" r="5" fill="#fff" />
        </g>
      </g>
    );
  };
  const selPlace = (key: string) => { setOpen(open === key ? null : key); };
  const methods: [Src, string][] = [['map', 'Toucher la carte'], ['search', 'Rechercher'], ['link', 'Coller un lien'], ['gps', 'Ma position']];
  const closeSheet = () => resetAdd();
  const doSave = () => { const name = nm.trim(); if (!name) { setMsg('Donne un nom au lieu.'); return; } saveNew(); setToast(`${name} enregistré`); setTimeout(() => setToast(''), 2600); };

  return (
    <div class="screen scr places">
      <div class="pl-head">
        <div style="min-width:0"><div class="muted" style="font-size:13px">{items.length} lieu{items.length > 1 ? 'x' : ''} · {online ? 'fond de carte en ligne' : 'carte hors ligne'}</div><h1 class="hd pl-h1">Adresses</h1></div>
        <button class="press pl-add" onClick={() => setAdding(true)} aria-expanded={adding}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>Ajouter un lieu</button>
      </div>

      <div class="pl-map">
        <svg viewBox={`0 0 330 ${H}`} width="100%" height={H} preserveAspectRatio="none" role="img" aria-label={tv ? 'Carte de tes adresses (fond OpenStreetMap)' : 'Plan schématique de tes adresses (hors ligne)'}>
          <clipPath id="mapclip"><rect width="330" height={H} /></clipPath>
          <rect width="330" height={H} fill="var(--s2)" />
          {tv ? <g clip-path="url(#mapclip)">{tv.tiles.map((t) => <image href={t.url} x={t.px} y={t.py} width="256" height="256" />)}</g> : (
            <g>
              <path d={`M-10 ${H * 0.76}C60 ${H * 0.68} 110 ${H * 0.86} 190 ${H * 0.8}S300 ${H * 0.6} 340 ${H * 0.68}V${H + 20}H-10z`} fill="var(--ice)" opacity=".22" />
              <rect x="200" y="18" width="96" height="60" rx="18" fill="var(--fil)" opacity=".28" />
              {[[14, 14, 64, 42], [92, 20, 84, 38], [18, 78, 60, 48], [96, 76, 80, 52], [210, 92, 92, 38]].map(([x, y, w, h]) => <rect x={x} y={y} width={w} height={h} rx="10" fill="var(--s)" opacity=".7" />)}
              <g fill="none" stroke="var(--bg)" stroke-width="9" stroke-linecap="round" opacity=".95"><path d="M-6 68H340" /><path d="M-6 140H340" /><path d="M86 -6V226" /><path d="M190 -6V226" /><path d={`M-6 ${H - 20}L340 28`} stroke-width="6" /></g>
              <g fill="none" stroke="var(--ln)" stroke-width="1" stroke-dasharray="4 5"><path d="M-6 68H340" /><path d="M86 -6V226" /><path d="M190 -6V226" /></g>
              <text x="216" y="52" font-size="11" font-weight="700" fill="var(--fil-t)" font-family="Inter,sans-serif">Parc</text>
            </g>
          )}
          {Object.entries(pts).filter(([k]) => { const it = byKey.get(k); return it && (kindF === null || kindF === 'fav' ? true : it.kind === kindF); }).map(([k, q]) => { const it = byKey.get(k)!; return <Pin x={q.x} y={q.y} c={COL[it.kind]} sel={open === k} name={it.name} onClick={() => selPlace(k)} />; })}
        </svg>
        {Object.keys(pts).length === 0 && <div class="pl-map-empty glass">Aucun lieu n’a encore de position. Ajoute un lieu avec « Toucher la carte », un lien ou ta position.</div>}
      </div>
      <div class="muted tiny" style="margin:6px 4px 0">{tv ? '© les contributeurs d’OpenStreetMap. Les tuiles de la zone affichée sont demandées au serveur de cartes.' : 'Plan dessiné sur l’appareil, sans fond de carte : rien n’est envoyé. Positions arrondies à 100 m.'}</div>

      <div class="hscroll scr pl-filters" role="group" aria-label="Filtrer les lieux">
        <button class="chip press" aria-pressed={kindF === null} onClick={() => setKindF(null)}><i style="background:var(--ink)" />Tous <span style="opacity:.7">{count(null)}</span></button>
        {KINDS.map((k) => <button class="chip press" aria-pressed={kindF === k} onClick={() => setKindF(kindF === k ? null : k)}><i style={`background:${COL[k]}`} />{KIND_PLURAL[k]} <span style="opacity:.7">{count(k)}</span></button>)}
        <button class="chip press" aria-pressed={kindF === 'fav'} onClick={() => setKindF(kindF === 'fav' ? null : 'fav')}>Favoris</button>
      </div>
      {toast && <div role="status" class="pl-toast">{toast}</div>}

      <div class="pl-list">
        {rows.map((p) => (
          <div class="card entry pl-card" style={`border-color:${open === p.key ? 'var(--ac)' : 'transparent'}`}>
            <button class="pl-row" aria-expanded={open === p.key} onClick={() => selPlace(p.key)}>
              <span class="pl-bar" style={`background:${COL[p.kind]}`} />
              <span class="grow"><span class="hd entry-name pl-name">{p.name}</span>
                <span class="pl-sub">{KIND_LABEL[p.kind]} · {p.visits > 0 ? `${visitsTxt(p.visits)} · dernière le ${fmtDate(p.last!)}` : (p.city ?? visitsTxt(0))}</span></span>
            </button>
            <div class="pl-acts">
              <a class="press pl-sec" href={plansDirections(p.name, p.coord)} target="_blank" rel="noopener noreferrer"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l16-7-7 16-2-7z" /></svg>Itinéraire</a>
              <button class="press pl-main" onClick={() => { prepareOpen.value = { where: 'out', preset: { place: p.name } }; }}>Ajouter une visite</button>
            </div>
            {open === p.key && detail(p)}
          </div>
        ))}
      </div>
      {rows.length === 0 && <div class="card pad" style="text-align:center;margin-top:10px"><LemurFace mood="ok" size={56} /><p class="muted">{items.length ? 'Aucun lieu de ce type pour l’instant.' : 'Aucune adresse. Ajoute un lieu, ou choisis « Extérieur » dans Préparer.'}</p></div>}

      {favs.length > 0 && (
        <section class="block pl-fav">
          <div class="block-head"><h2>Mes adresses préférées</h2></div>
          <div class="chips-wrap">{favs.map((f) => <button class="chip" onClick={() => prefill(f)}>{f.name}</button>)}</div>
          <div class="muted tiny">Toucher un nom le recopie dans « Ajouter un lieu ».</div>
        </section>
      )}
      <div class="syrup-row"><span class="grow"><b>Fond de carte en ligne</b><span class="muted small">{online ? 'Actif : la zone affichée est envoyée au serveur de tuiles OpenStreetMap.' : 'Désactivé : carte dessinée sur l’appareil, rien n’est envoyé.'}</span></span><Switch checked={online} onChange={setOnline} label="Fond de carte en ligne" /></div>
      <div class="syrup-row"><span class="grow"><b>Recherche d’adresse en ligne</b><span class="muted small">{search ? 'Actif : le texte que tu valides est envoyé à OpenStreetMap Nominatim (avec l’adresse du site comme référent). Rien d’autre.' : 'Désactivé : aucune adresse n’est envoyée. Active-la pour chercher un lieu par son nom ou son adresse.'}</span></span><Switch checked={search} onChange={setSearch} label="Recherche d’adresse en ligne" /></div>

      <Sheet open={adding} onClose={closeSheet} title="Ajouter un lieu">
        <div class="pl-sh-head"><h2 class="hd" style="font-size:26px">Ajouter un lieu</h2>
          <button class="press pl-x" aria-label="Fermer" onClick={closeSheet}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
        <span class="pl-lbl">Comment placer le lieu ?</span>
        <div class="pl-seg" role="radiogroup" aria-label="Méthode">
          {methods.map(([m, l]) => <button role="radio" aria-checked={src === m} class={src === m ? 'on' : ''} onClick={() => { setSrc(m); setMsg(''); setHits(null); }}>{l}</button>)}
        </div>
        {src === 'none' && <p class="pl-note">La position est facultative : choisis une façon de placer le lieu, ou enregistre-le sans position.</p>}
        {src === 'map' && (online ? <TapMap center={dc ?? center} picked={dc} onPick={(c) => { setDc(c); setMsg('Épingle posée'); }} /> : (
          <div class="pl-note">La carte à toucher utilise le fond OpenStreetMap, désactivé par défaut : la zone affichée serait demandée au serveur de cartes.
            <button class="press pl-sec" style="margin-top:8px;width:100%" onClick={() => setOnline(true)}>Activer le fond de carte en ligne</button></div>
        ))}
        {src === 'search' && (
          <div style="margin-top:10px">
            <button role="switch" aria-checked={search} class="pl-sw" onClick={() => setSearch(!search)}><span class="pl-swt" data-on={search}><span /></span><span class="grow">Activer la recherche d’adresse</span></button>
            <p class="pl-note" style="margin-top:8px">Seule l’adresse tapée est envoyée à OpenStreetMap, une fois validée. Rien d’autre.</p>
            <form class="pl-srch" style={`opacity:${search ? 1 : 0.45}`} onSubmit={(e) => { e.preventDefault(); if (!busy && search) void runSearch(); }}>
              <input class="pl-fld" aria-label="Adresse à chercher" placeholder="Adresse ou nom du lieu" value={q} disabled={!search} onInput={(e) => setQ((e.target as HTMLInputElement).value)} />
              <button class="press pl-main" type="submit" disabled={!search || q.trim().length < 3 || busy}>{busy ? '…' : 'Rechercher'}</button>
            </form>
            {!search && <p class="pl-note">Active d’abord la recherche d’adresse.</p>}
            {hits && hits.length > 0 && <div class="hit-list" style="margin-top:8px">{hits.map((h) => <button class="btn btn-secondary small-btn" onClick={() => { setDc(h.coord); if (!nm.trim()) setNm(h.name); setHits(null); setMsg('Adresse choisie, épingle posée'); }}>{h.label || h.name}</button>)}</div>}
          </div>
        )}
        {src === 'link' && (
          <div style="margin-top:10px">
            <input class="pl-fld" aria-label="Lien Plans ou Google Maps" placeholder="Lien partagé depuis Plans" value={link} onInput={(e) => setLink((e.target as HTMLInputElement).value)} />
            <button class="press pl-sec" style="margin-top:8px;width:100%" disabled={!link.trim()} onClick={fromLink}>Lire la position du lien</button>
          </div>
        )}
        {src === 'gps' && (
          <div style="margin-top:10px">
            <p class="pl-note" style="margin:0 2px 8px">La position n’est lue qu’au toucher, et arrondie à 100 m.</p>
            <button class="press pl-sec" style="width:100%" onClick={() => locate(nm, (c) => { setDc(c); setMsg('Ta position, arrondie à 100 m : épingle posée'); })}>Utiliser ma position</button>
          </div>
        )}
        {dc && <p class="pl-msg" role="status">Position retenue : {dc[0].toFixed(3)}, {dc[1].toFixed(3)}</p>}
        {msg && <p class={`pl-msg ${/^(Active|Donne|Lien court|Lien Plans|Recherche|Aucun|Position)/.test(msg) ? 'bad' : ''}`} role="status">{msg}</p>}
        {geoErr && <p class="pl-msg bad" role="status">{geoErr}</p>}

        <span class="pl-lbl">Type de lieu</span>
        <div class="chips-wrap" role="group" aria-label="Type de lieu">{KINDS.map((k) => <button class="chip press" aria-pressed={kind === k} onClick={() => setKind(k)}><i style={`background:${COL[k]}`} />{KIND_LABEL[k]}</button>)}</div>
        <p class="pl-note" style="font-size:12px;margin-top:6px">Un torréfacteur se place où tu veux : toucher la carte, adresse ou lien, pas seulement ta position.</p>
        <span class="pl-lbl">Nom du lieu</span>
        <input class="pl-fld" aria-label="Nom du lieu" placeholder="Ex. Café Seongsu" value={nm} onInput={(e) => setNm((e.target as HTMLInputElement).value)} />
        <input class="pl-fld" style="margin-top:8px" aria-label="Ville" placeholder="Ville (facultatif)" value={city} onInput={(e) => setCity((e.target as HTMLInputElement).value)} />
        <button class="press pl-save" onClick={doSave}>Enregistrer le lieu</button>
      </Sheet>
    </div>
  );
}
