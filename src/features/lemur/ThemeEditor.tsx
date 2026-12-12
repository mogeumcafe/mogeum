import { useState } from 'preact/hooks';
import { useKv } from '../../db/kv';
import { Lemur } from '../../components/Lemur';
import { ITEMS, resolveLook } from '../../domain/wardrobe';
import { THEME_RADII, ZONE_PRESETS, autoTheme, cleanTheme, distanceKm, type CondPart, type CondSeason, type CondWeather, type ThemeCond, type ThemeZone } from '../../domain/geotheme';
import { coordFor, type CoordMap } from '../../domain/places';
import { normalizeFavs, type FavPlace } from '../../domain/favplaces';
import { roundCoord, type Coord } from '../../domain/map';
import { searchAddress } from '../../services/geosearch';
import { readCache, readCoords } from '../../services/weather';
import type { GeoHit } from '../../domain/nominatim';
import { TapMap } from '../places/TapMap';

const HEADS = ITEMS.filter((i) => i.slot === 'head'), FACES = ITEMS.filter((i) => i.slot === 'face'), NECKS = ITEMS.filter((i) => i.slot === 'neck'), HANDS = ITEMS.filter((i) => i.slot === 'hand');
type Mode = 'none' | 'region' | 'lieu' | 'gps' | 'saved' | 'search' | 'map';
const WEATHER: [CondWeather, string][] = [['rain', 'Pluie'], ['snow', 'Neige'], ['hot', 'Chaud (28 °C et +)'], ['cold', 'Froid (5 °C et -)']];
const SEASONS: [CondSeason, string][] = [['printemps', 'Printemps'], ['ete', 'Été'], ['automne', 'Automne'], ['hiver', 'Hiver']];
const PARTS: [CondPart, string][] = [['matin', 'Matin'], ['apres-midi', 'Après-midi'], ['soir', 'Soir'], ['nuit', 'Nuit']];

/** Quelques thèmes prêts à activer (modifiables ensuite). */
export const THEME_TEMPLATES: ThemeZone[] = [
  { id: 'my-t-ete', name: 'Vacances d’été', line: 'Sable, soleil et un glacé !', lat: 0, lng: 0, radiusKm: 0, head: 'sombrero', face: 'glasses', hand: 'cup', cond: { from: '07-01', to: '08-31' } },
  { id: 'my-t-soir', name: 'Soirée cosy', line: 'Un dernier café, doucement.', lat: 0, lng: 0, radiusKm: 0, head: 'headphones', neck: 'scarfR', cond: { part: 'soir' } },
  { id: 'my-t-pluie', name: 'Matin de pluie', line: 'Je reste au sec avec ma tasse.', lat: 0, lng: 0, radiusKm: 0, head: 'newsboy', hand: 'cup', cond: { weather: 'rain', part: 'matin' } }
];

const condText = (c?: ThemeCond) => c ? [c.weather && WEATHER.find((x) => x[0] === c.weather)![1].split(' (')[0], c.season && SEASONS.find((x) => x[0] === c.season)![1], c.part && PARTS.find((x) => x[0] === c.part)![1], c.from && c.to && `${c.from.split('-').reverse().join('/')} au ${c.to.split('-').reverse().join('/')}`].filter(Boolean).join(' · ') : '';
export const themeSummary = (t: ThemeZone) => [t.radiusKm > 0 ? `Zone de ${t.radiusKm} km` : '', condText(t.cond)].filter(Boolean).join(' · ') || 'Choix manuel';

/** Éditeur de thème de lieu : zone (région, lieu connu, position, adresse enregistrée, recherche, carte), rayon, conditions, aperçu en direct. */
export function ThemeEditor({ draft, setDraft, onSave, geosearch, online }: { draft: ThemeZone; setDraft: (t: ThemeZone | null) => void; onSave: () => void; geosearch: boolean; online: boolean }) {
  const [mode, setMode] = useState<Mode>(draft.radiusKm > 0 ? 'lieu' : 'none');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''); const [hits, setHits] = useState<GeoHit[] | null>(null); const [busy, setBusy] = useState(false);
  const [coords] = useKv<CoordMap>('placecoords', {}); const [rawFavs] = useKv<FavPlace[]>('favplaces', []);
  const saved = normalizeFavs(rawFavs).map((f) => ({ f, c: coordFor(coords, f.name) })).filter((x) => x.c) as { f: FavPlace; c: Coord }[];
  const set = (p: Partial<ThemeZone>) => setDraft({ ...draft, ...p });
  const setCond = (p: Partial<ThemeCond>) => { const c = { ...draft.cond, ...p } as ThemeCond; for (const k of Object.keys(c) as (keyof ThemeCond)[]) if (!c[k]) delete c[k]; set({ cond: c }); };
  const place = (name: string, c: Coord, radiusKm: number) => { setDraft({ ...draft, name: draft.name.trim() ? draft.name : name, lat: c[0], lng: c[1], radiusKm: draft.radiusKm || radiusKm }); };
  const pick = (slot: 'head' | 'face' | 'neck' | 'hand', list: typeof HEADS, label: string) => (
    <div><div class="muted tiny">{label}</div>
      <div class="chips-wrap"><button class="chip" aria-pressed={!draft[slot]} onClick={() => set({ [slot]: undefined })}>Rien</button>
        {list.map((i) => <button class="chip" aria-pressed={draft[slot] === i.id} onClick={() => set({ [slot]: i.id })}>{i.name}</button>)}</div></div>
  );
  const flag = draft.flag ?? ['#E8456B', '#FFFFFF', '#3D9BFF'];
  const modeBtn = (m: Mode, label: string) => <button class="chip" aria-pressed={mode === m} onClick={() => { setMode(m); setMsg(''); }}>{label}</button>;
  const geo = draft.radiusKm > 0;
  async function run() { setBusy(true); setMsg(''); setHits(null); const h = await searchAddress(q); setBusy(false); if (h === null) { setMsg('Recherche indisponible.'); return; } setHits(h); if (!h.length) setMsg('Aucun résultat.'); }

  // Aperçu en direct : le thème tel qu'il habillerait Lemur-nim, et s'il serait actif en ce moment.
  const clean = cleanTheme(draft.name.trim() ? draft : { ...draft, name: 'Aperçu' });
  const look = resolveLook(['gat'], {}, [], clean ?? draft);
  const pos = readCoords(); const wx = readCache(6 * 3_600_000);
  const active = clean && autoTheme(pos, [clean], new Date(), wx)?.id === clean.id;
  const far = clean && geo && pos ? Math.round(distanceKm(pos.lat, pos.lon, clean.lat, clean.lng)) : null;

  return (
    <div class="card pad my-editor">
      <div class="theme-live">
        <Lemur size={96} costume={look.costume} flag={look.flag} />
        <div class="grow"><b class="hd">{draft.name.trim() || 'Nouveau thème'}</b>
          <div class="muted small">« {draft.line.trim() || `${draft.name.trim() || 'Ce thème'} !`} »</div>
          <div class="muted tiny">{!clean || (!geo && !draft.cond) ? 'Thème manuel : à appliquer toi-même.' : active ? 'Actif en ce moment avec ta position et la météo connues.' : geo && !pos ? 'Position inconnue : ouvre l’accueil avec la météo pour la mémoriser.' : geo && far != null && far > draft.radiusKm ? `Inactif : tu es à environ ${far} km du lieu.` : 'Inactif : une condition n’est pas remplie en ce moment.'}</div></div>
      </div>
      <input class="my-input" aria-label="Nom du thème" placeholder="Nom (ex. Chez moi, Lyon, Vacances)" maxLength={30} value={draft.name} onInput={(e) => set({ name: (e.target as HTMLInputElement).value })} />
      <input class="my-input" aria-label="Phrase de Lemur-nim" placeholder="Sa phrase (facultatif)" maxLength={90} value={draft.line} onInput={(e) => set({ line: (e.target as HTMLInputElement).value })} />
      {pick('head', HEADS, 'Sur la tête')}{pick('face', FACES, 'Visage')}{pick('neck', NECKS, 'Cou')}{pick('hand', HANDS, 'En main')}
      {draft.neck === 'flagscarf' && <div class="my-opts"><span class="muted small">Couleurs de l’écharpe</span>{[0, 1, 2].map((i) => <input type="color" aria-label={`Couleur ${i + 1} de l’écharpe`} value={flag[i]} onInput={(e) => { const f = [...flag] as [string, string, string]; f[i] = (e.target as HTMLInputElement).value; set({ flag: f }); }} />)}</div>}

      <div class="lbl" style="margin:4px 0 0">Zone (facultative)</div>
      <div class="chips-wrap">
        {modeBtn('none', 'Aucune')}{modeBtn('region', 'Pays ou région')}{modeBtn('lieu', 'Lieu connu')}{modeBtn('gps', 'Ma position')}{modeBtn('saved', 'Adresse enregistrée')}
        {geosearch && modeBtn('search', 'Recherche')}{modeBtn('map', 'Sur la carte')}
      </div>
      {mode === 'none' && geo && <button class="btn btn-secondary small-btn" onClick={() => set({ lat: 0, lng: 0, radiusKm: 0 })}>Retirer la zone</button>}
      {(mode === 'region' || mode === 'lieu') && <div class="chips-wrap">{ZONE_PRESETS.filter((z) => z.group === mode).map((z) => (
        <button class="chip" aria-pressed={geo && Math.abs(draft.lat - z.lat) < 0.01 && Math.abs(draft.lng - z.lng) < 0.01} onClick={() => setDraft({ ...draft, name: draft.name.trim() ? draft.name : z.name, lat: z.lat, lng: z.lng, radiusKm: z.radiusKm, head: draft.head ?? z.head, hand: draft.hand ?? z.hand })}>{z.name}</button>))}</div>}
      {mode === 'gps' && <button class="btn btn-secondary small-btn" onClick={() => { if (!navigator.geolocation) { setMsg('Position indisponible.'); return; } navigator.geolocation.getCurrentPosition((p) => { const c = roundCoord(p.coords.latitude, p.coords.longitude); place('Ici', c, 5); setMsg('Zone enregistrée, arrondie à 500 m.'); }, () => setMsg('Position refusée ou introuvable.'), { timeout: 8000 }); }}>Utiliser ma position (une fois)</button>}
      {mode === 'saved' && (saved.length ? <div class="chips-wrap">{saved.map(({ f, c }) => <button class="chip" onClick={() => place(f.name, c, 1)}>{f.name}</button>)}</div> : <p class="muted small">Aucune adresse enregistrée avec une position : place-en une dans Adresses.</p>)}
      {mode === 'search' && geosearch && (
        <div class="place-add">
          <form class="out-row" onSubmit={(e) => { e.preventDefault(); if (!busy) void run(); }}><input aria-label="Adresse à chercher" placeholder="Adresse ou lieu" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /><button class="btn btn-secondary small-btn" type="submit" disabled={q.trim().length < 3 || busy}>{busy ? '…' : 'Chercher'}</button></form>
          {hits && hits.length > 0 && <div class="hit-list">{hits.map((h) => <button class="btn btn-secondary small-btn" onClick={() => { place(h.name, h.coord, 5); setHits(null); }}>{h.label || h.name}</button>)}</div>}
        </div>
      )}
      {mode === 'map' && (online ? <TapMap center={geo ? [draft.lat, draft.lng] : (pos ? [pos.lat, pos.lon] : [48.8566, 2.3522])} picked={geo ? [draft.lat, draft.lng] : undefined} onPick={(c) => place('Sur la carte', c, 5)} /> : <p class="muted small">Active « Fond de carte en ligne » dans Adresses pour toucher la carte.</p>)}
      {geo && <><div class="muted tiny">Rayon</div><div class="chips-wrap">{THEME_RADII.map((r) => <button class="chip" aria-pressed={draft.radiusKm === r} onClick={() => set({ radiusKm: r })}>{r} km</button>)}
        {!THEME_RADII.includes(draft.radiusKm as 1) && <button class="chip" aria-pressed>{draft.radiusKm} km</button>}</div></>}

      <div class="lbl" style="margin:4px 0 0">Conditions (facultatives, toutes doivent être vraies)</div>
      <div><div class="muted tiny">Météo (celle déjà connue de l’accueil)</div><div class="chips-wrap"><button class="chip" aria-pressed={!draft.cond?.weather} onClick={() => setCond({ weather: undefined })}>Peu importe</button>{WEATHER.map(([k, l]) => <button class="chip" aria-pressed={draft.cond?.weather === k} onClick={() => setCond({ weather: k })}>{l}</button>)}</div></div>
      <div><div class="muted tiny">Saison</div><div class="chips-wrap"><button class="chip" aria-pressed={!draft.cond?.season} onClick={() => setCond({ season: undefined })}>Toutes</button>{SEASONS.map(([k, l]) => <button class="chip" aria-pressed={draft.cond?.season === k} onClick={() => setCond({ season: k })}>{l}</button>)}</div></div>
      <div><div class="muted tiny">Moment de la journée</div><div class="chips-wrap"><button class="chip" aria-pressed={!draft.cond?.part} onClick={() => setCond({ part: undefined })}>Toute la journée</button>{PARTS.map(([k, l]) => <button class="chip" aria-pressed={draft.cond?.part === k} onClick={() => setCond({ part: k })}>{l}</button>)}</div></div>
      <div><div class="muted tiny">Période de dates (chaque année)</div>
        <div class="fld-date">
          <input type="date" aria-label="Début de la période" value={draft.cond?.from ? `2024-${draft.cond.from}` : ''} onInput={(e) => { const v = (e.target as HTMLInputElement).value; setCond({ from: v ? v.slice(5) : undefined, to: draft.cond?.to ?? (v ? v.slice(5) : undefined) }); }} />
          <span class="muted small">au</span>
          <input type="date" aria-label="Fin de la période" value={draft.cond?.to ? `2024-${draft.cond.to}` : ''} onInput={(e) => { const v = (e.target as HTMLInputElement).value; setCond({ to: v ? v.slice(5) : undefined, from: draft.cond?.from ?? (v ? v.slice(5) : undefined) }); }} />
          {(draft.cond?.from || draft.cond?.to) && <button class="btn btn-secondary small-btn" onClick={() => setCond({ from: undefined, to: undefined })}>Effacer</button>}
        </div></div>
      {msg && <p class="muted small" role="status">{msg}</p>}
      <p class="muted tiny">Confidentialité : la position est lue sur l’appareil, arrondie à 500 m, et rien n’est envoyé pour choisir le thème. L’accueil réutilise la dernière position déjà connue de la météo.</p>
      <div class="detail-actions"><button class="btn btn-secondary small-btn" onClick={() => setDraft(null)}>Annuler</button><button class="btn btn-primary small-btn" disabled={!draft.name.trim()} onClick={onSave}>Enregistrer le thème</button></div>
    </div>
  );
}
