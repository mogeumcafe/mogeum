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
const NOTE: Record<Mode, string> = {
  none: 'Sans zone, le thème ne dépend que de ses conditions, ou reste à appliquer à la main.',
  region: 'Le thème vaut dans tout le pays ou la région choisis, détectés sur l’appareil.',
  lieu: 'Un monument ou un lieu connu sert de centre ; choisis ensuite le rayon.',
  gps: 'La position est lue au toucher, arrondie à 500 m.',
  saved: 'Utilise une adresse déjà enregistrée dans Adresses.',
  search: 'Seule l’adresse tapée est envoyée à OpenStreetMap, une fois validée. Rien d’autre.',
  map: 'Touche la carte pour placer le centre de la zone.'
};
/** Régions (par opposition aux pays) du catalogue de zones, pour l'étiquette des modèles. */
const REGIONS = new Set(['bretagne', 'provence']);
export const presetKind = (id: string, group: 'region' | 'lieu') => (group === 'lieu' ? 'Lieu' : REGIONS.has(id) ? 'Région' : 'Pays');

/** Quelques thèmes prêts à activer (modifiables ensuite). */
export const THEME_TEMPLATES: ThemeZone[] = [
  { id: 'my-t-ete', name: 'Vacances d’été', line: 'Sable, soleil et un glacé !', lat: 0, lng: 0, radiusKm: 0, head: 'sombrero', face: 'glasses', hand: 'cup', cond: { from: '07-01', to: '08-31' } },
  { id: 'my-t-soir', name: 'Soirée cosy', line: 'Un dernier café, doucement.', lat: 0, lng: 0, radiusKm: 0, head: 'headphones', neck: 'scarfR', cond: { part: 'soir' } },
  { id: 'my-t-pluie', name: 'Matin de pluie', line: 'Je reste au sec avec ma tasse.', lat: 0, lng: 0, radiusKm: 0, head: 'newsboy', hand: 'cup', cond: { weather: 'rain', part: 'matin' } }
];

const condText = (c?: ThemeCond) => c ? [c.weather && WEATHER.find((x) => x[0] === c.weather)![1].split(' (')[0], c.season && SEASONS.find((x) => x[0] === c.season)![1], c.part && PARTS.find((x) => x[0] === c.part)![1], c.from && c.to && `${c.from.split('-').reverse().join('/')} au ${c.to.split('-').reverse().join('/')}`].filter(Boolean).join(' · ') : '';
export const themeSummary = (t: ThemeZone) => [t.radiusKm > 0 ? `Zone de ${t.radiusKm} km` : '', condText(t.cond)].filter(Boolean).join(' · ') || 'Choix manuel';
/** Ligne de zone d'une carte de la liste : pays ou région, lieu avec rayon, conditions. */
export const zoneLine = (t: ThemeZone) => [t.radiusKm >= 100 ? 'Pays ou région' : t.radiusKm > 0 ? `Lieu · rayon ${t.radiusKm} km` : '', condText(t.cond)].filter(Boolean).join(' · ') || 'Choix manuel';
export const accessoriesOf = (t: { head?: string; face?: string; neck?: string; hand?: string }) => [t.head, t.face, t.neck, t.hand].map((id) => ITEMS.find((i) => i.id === id)?.name).filter(Boolean).join(', ') || 'Sans accessoire';

const two = (v: string) => (v.length === 1 ? `0${v}` : v);
const okDay = (d: string, m: string) => /^\d{1,2}$/.test(d) && /^\d{1,2}$/.test(m) && +m >= 1 && +m <= 12 && +d >= 1 && +d <= 31;

/**
 * Éditeur de thème de lieu, plein écran : aperçu en direct, nom et phrase, zone (pays ou région, lieu connu, position, adresse
 * enregistrée, recherche, carte), rayon, conditions, accessoires, costumes automatiques, barre Annuler / Enregistrer.
 */
export function ThemeEditor({ draft, setDraft, onSave, geosearch, online, auto, setAuto }: { draft: ThemeZone; setDraft: (t: ThemeZone | null) => void; onSave: () => void; geosearch: boolean; online: boolean; auto: boolean; setAuto: (v: boolean) => void }) {
  const [mode, setMode] = useState<Mode>(draft.radiusKm >= 100 ? 'region' : draft.radiusKm > 0 ? 'lieu' : 'none');
  const [msg, setMsg] = useState('');
  const [q, setQ] = useState(''); const [hits, setHits] = useState<GeoHit[] | null>(null); const [busy, setBusy] = useState(false);
  const [per, setPer] = useState(() => { const f = draft.cond?.from?.split('-') ?? ['', ''], t = draft.cond?.to?.split('-') ?? ['', '']; return { d1: f[1] ?? '', m1: f[0] ?? '', d2: t[1] ?? '', m2: t[0] ?? '' }; });
  const [coords] = useKv<CoordMap>('placecoords', {}); const [rawFavs] = useKv<FavPlace[]>('favplaces', []);
  const saved = normalizeFavs(rawFavs).map((f) => ({ f, c: coordFor(coords, f.name) })).filter((x) => x.c) as { f: FavPlace; c: Coord }[];
  const set = (p: Partial<ThemeZone>) => setDraft({ ...draft, ...p });
  const setCond = (p: Partial<ThemeCond>) => { const c = { ...draft.cond, ...p } as ThemeCond; for (const k of Object.keys(c) as (keyof ThemeCond)[]) if (!c[k]) delete c[k]; set({ cond: c }); };
  const place = (name: string, c: Coord, radiusKm: number) => { setDraft({ ...draft, name: draft.name.trim() ? draft.name : name, lat: c[0], lng: c[1], radiusKm: draft.radiusKm || radiusKm }); };
  const setPeriod = (p: Partial<typeof per>) => {
    const n = { ...per, ...p }; setPer(n);
    if (okDay(n.d1, n.m1) && okDay(n.d2, n.m2)) setCond({ from: `${two(n.m1)}-${two(n.d1)}`, to: `${two(n.m2)}-${two(n.d2)}` });
    else if (!n.d1 && !n.m1 && !n.d2 && !n.m2) setCond({ from: undefined, to: undefined });
  };
  const perOk = okDay(per.d1, per.m1) && okDay(per.d2, per.m2);
  const chip = (on: boolean, label: string, fn: () => void) => <button class="chip press" aria-pressed={on} onClick={fn}>{label}</button>;
  const pick = (slot: 'head' | 'face' | 'neck' | 'hand', list: typeof HEADS, label: string) => (
    <div><span class="te-lbl">{label}</span>
      <div class="chips-wrap">{chip(!draft[slot], 'Aucun', () => set({ [slot]: undefined }))}
        {list.map((i) => chip(draft[slot] === i.id, i.name, () => set({ [slot]: i.id })))}</div></div>
  );
  const flag = draft.flag ?? ['#E8456B', '#FFFFFF', '#3D9BFF'];
  const modeBtn = (m: Mode, label: string) => chip(mode === m, label, () => { setMode(m); setMsg(''); });
  const geo = draft.radiusKm > 0;
  async function run() { setBusy(true); setMsg(''); setHits(null); const h = await searchAddress(q); setBusy(false); if (h === null) { setMsg('Recherche indisponible.'); return; } setHits(h); if (!h.length) setMsg('Aucun résultat.'); }

  // Aperçu en direct : le thème tel qu'il habillerait Lemur-nim, et s'il serait actif en ce moment.
  const clean = cleanTheme(draft.name.trim() ? draft : { ...draft, name: 'Aperçu' });
  const look = resolveLook(['gat'], {}, [], clean ?? draft);
  const pos = readCoords(); const wx = readCache(6 * 3_600_000);
  const active = clean && autoTheme(pos, [{ ...clean, off: false }], new Date(), wx)?.id === clean.id;
  const far = clean && geo && pos ? Math.round(distanceKm(pos.lat, pos.lon, clean.lat, clean.lng)) : null;
  const status = !clean || (!geo && !draft.cond) ? 'Thème manuel : à appliquer toi-même.' : active ? 'Actif en ce moment avec ta position et la météo connues.' : geo && !pos ? 'Position inconnue : ouvre l’accueil avec la météo pour la mémoriser.' : geo && far != null && far > draft.radiusKm ? `Inactif : tu es à environ ${far} km du lieu.` : 'Inactif : une condition n’est pas remplie en ce moment.';
  const sum = (slot: 'head' | 'neck' | 'hand') => ITEMS.find((i) => i.id === draft[slot])?.name ?? 'Aucun';
  const rr = Math.min(70, 12 + Math.log10(Math.max(1, draft.radiusKm)) * 30);

  return (
    <div class="te scr" role="dialog" aria-modal="true" aria-label="Thème de Lemur-nim">
      <div class="te-in">
        <div class="muted" style="font-size:13px">Réglages › Garde-robe › Thèmes de lieu</div>
        <h1 class="hd" style="font-size:32px;line-height:1.1">Thème de Lemur-nim</h1>

        <div class="card te-prev">
          <div class="te-cap">Aperçu en direct</div>
          <Lemur size={150} costume={look.costume} flag={look.flag} />
          <div class="hd" style="font-size:22px;text-align:center;margin-top:2px">{draft.name.trim() || 'Thème sans nom'}</div>
          <div class="muted" style="font-size:13px;text-align:center;line-height:1.35;margin:2px 6px 8px">{draft.line.trim() || 'Pas de phrase pour ce thème.'}</div>
          <div class="chips-wrap" style="justify-content:center">
            {([['Coiffe ', 'head'], ['Cou ', 'neck'], ['Main ', 'hand']] as const).map(([k, s]) => <span class="chip te-sum"><span class="muted" style="font-weight:500">{k}</span>{sum(s)}</span>)}
          </div>
          <div class="muted tiny" style="margin-top:8px;text-align:center" role="status">{status}</div>
        </div>

        <div class="card te-sec">
          <h2 class="hd">Nom et phrase</h2>
          <span class="te-lbl">Nom du thème</span>
          <input class="te-fld" aria-label="Nom du thème" placeholder="Nom (ex. Chez moi, Lyon, Vacances)" maxLength={30} value={draft.name} onInput={(e) => set({ name: (e.target as HTMLInputElement).value })} />
          <span class="te-lbl">Phrase de Lemur-nim</span>
          <input class="te-fld" aria-label="Phrase de Lemur-nim" placeholder="Sa phrase (facultatif)" maxLength={90} value={draft.line} onInput={(e) => set({ line: (e.target as HTMLInputElement).value })} />
        </div>

        <div class="card te-sec">
          <h2 class="hd">Zone</h2>
          <div class="muted" style="font-size:13px;margin-bottom:8px">Où le thème s’applique.</div>
          <div class="chips-wrap">
            {modeBtn('none', 'Aucune')}{modeBtn('region', 'Pays ou région')}{modeBtn('lieu', 'Lieu connu')}{modeBtn('gps', 'Ma position')}{modeBtn('saved', 'Adresse enregistrée')}
            {modeBtn('search', 'Rechercher')}{modeBtn('map', 'Toucher la carte')}
          </div>
          <p class="te-note">{NOTE[mode]}</p>
          {mode === 'none' && geo && <button class="btn btn-secondary small-btn" onClick={() => set({ lat: 0, lng: 0, radiusKm: 0 })}>Retirer la zone</button>}
          {(mode === 'region' || mode === 'lieu') && <div class="chips-wrap" style="margin-top:10px">{ZONE_PRESETS.filter((z) => z.group === mode).map((z) => chip(geo && Math.abs(draft.lat - z.lat) < 0.01 && Math.abs(draft.lng - z.lng) < 0.01, z.name,
            () => setDraft({ ...draft, name: draft.name.trim() ? draft.name : z.name, lat: z.lat, lng: z.lng, radiusKm: z.radiusKm, head: draft.head ?? z.head, hand: draft.hand ?? z.hand })))}</div>}
          {mode === 'gps' && <button class="btn btn-secondary" style="margin-top:10px;width:100%" onClick={() => { if (!navigator.geolocation) { setMsg('Position indisponible.'); return; } navigator.geolocation.getCurrentPosition((p) => { const c = roundCoord(p.coords.latitude, p.coords.longitude); place('Ici', c, 5); setMsg('Zone enregistrée, arrondie à 500 m.'); }, () => setMsg('Position refusée ou introuvable.'), { timeout: 8000 }); }}>Utiliser ma position (une fois)</button>}
          {mode === 'saved' && (saved.length ? <div class="chips-wrap" style="margin-top:10px">{saved.map(({ f, c }) => chip(false, f.name, () => place(f.name, c, 1)))}</div> : <p class="te-note">Aucune adresse enregistrée avec une position : place-en une dans Adresses.</p>)}
          {mode === 'search' && (geosearch ? (
            <div style="margin-top:10px">
              <form class="te-srch" onSubmit={(e) => { e.preventDefault(); if (!busy) void run(); }}><input class="te-fld" aria-label="Adresse à chercher" placeholder="Ville ou adresse" value={q} onInput={(e) => setQ((e.target as HTMLInputElement).value)} /><button class="btn btn-secondary" type="submit" disabled={q.trim().length < 3 || busy}>{busy ? '…' : 'Chercher'}</button></form>
              {hits && hits.length > 0 && <div class="hit-list" style="margin-top:8px">{hits.map((h) => <button class="btn btn-secondary small-btn" onClick={() => { place(h.name, h.coord, 5); setHits(null); }}>{h.label || h.name}</button>)}</div>}
            </div>
          ) : <p class="te-note">Active « Recherche d’adresse en ligne » dans Adresses pour chercher une adresse.</p>)}
          {mode === 'map' && (online ? <div style="margin-top:10px"><TapMap center={geo ? [draft.lat, draft.lng] : (pos ? [pos.lat, pos.lon] : [48.8566, 2.3522])} picked={geo ? [draft.lat, draft.lng] : undefined} onPick={(c) => place('Sur la carte', c, 5)} /></div> : <p class="te-note">Active « Fond de carte en ligne » dans Adresses pour toucher la carte.</p>)}
          {geo && mode !== 'region' && (
            <>
              <div class="te-rad"><span class="te-lbl" style="margin:0">Rayon</span><span class="hd" style="font-size:26px;font-variant-numeric:tabular-nums" aria-live="polite">{draft.radiusKm} km</span></div>
              <div class="te-seg" role="radiogroup" aria-label="Rayon">
                {THEME_RADII.map((r) => <button role="radio" aria-checked={draft.radiusKm === r} class={draft.radiusKm === r ? 'on' : ''} onClick={() => set({ radiusKm: r })}>{r} km</button>)}
              </div>
              <div class="te-mini" role="img" aria-label="Schéma du rayon choisi">
                <svg viewBox="0 0 330 150" width="100%" height="150" preserveAspectRatio="none">
                  <path d="M-10 118C50 100 100 130 170 118S290 90 340 104V160H-10z" fill="var(--ice)" opacity=".22" /><rect x="228" y="14" width="76" height="40" rx="12" fill="var(--fil)" opacity=".28" />
                  <g fill="none" stroke="var(--bg)" stroke-width="8" stroke-linecap="round"><path d="M-6 50H336" /><path d="M-6 100H336" /><path d="M80 -6V156" /><path d="M200 -6V156" /><path d="M-6 140L336 20" stroke-width="5" /></g>
                  <circle cx="165" cy="78" r={rr} fill="var(--lil)" fill-opacity=".2" stroke="var(--lil)" stroke-width="2.5" stroke-dasharray="6 5" /><circle cx="165" cy="78" r="7" fill="var(--ink)" stroke="#fff" stroke-width="2.5" />
                </svg>
              </div>
              <div class="muted tiny" style="margin-top:4px">Schéma : le rayon n’est pas à l’échelle d’une vraie carte.</div>
            </>
          )}
          {geo && mode === 'region' && <p class="te-note">Pas de rayon : le thème vaut dans tout le pays ou la région. Si un lieu plus précis (la Tour Eiffel dans la France, par exemple) a aussi un thème, c’est lui qui gagne.</p>}
          {msg && <p class="te-note" role="status" style="color:var(--fil-t);font-weight:600">{msg}</p>}
        </div>

        <div class="card te-sec">
          <h2 class="hd">Conditions</h2>
          <div class="muted" style="font-size:13px;margin-bottom:2px">Facultatives. Sans condition, le thème vaut toujours. Toutes les conditions renseignées doivent être vraies.</div>
          {([['Météo (celle déjà connue de l’accueil)', 'weather', WEATHER], ['Saison', 'season', SEASONS], ['Moment de la journée', 'part', PARTS]] as const).map(([name, key, opts]) => {
            const cur = draft.cond?.[key] as string | undefined; const lab = (opts as readonly (readonly [string, string])[]).find((o) => o[0] === cur)?.[1];
            return (
              <div>
                <span class="te-lbl te-lbl2"><span>{name}</span><span style={`color:${cur ? 'var(--lat-t)' : 'var(--sub)'}`}>{lab ? lab.split(' (')[0] : 'sans condition'}</span></span>
                <div class="chips-wrap">{(opts as readonly (readonly [string, string])[]).map(([k, l]) => chip(cur === k, l, () => setCond({ [key]: cur === k ? undefined : k } as Partial<ThemeCond>)))}</div>
              </div>
            );
          })}
          <span class="te-lbl te-lbl2"><span>Période de dates (chaque année)</span><span style={`color:${perOk ? 'var(--lat-t)' : 'var(--sub)'}`}>{perOk ? `du ${two(per.d1)}/${two(per.m1)} au ${two(per.d2)}/${two(per.m2)}` : 'sans condition'}</span></span>
          <div class="te-per">
            <span class="muted">Du</span>
            <input class="te-dn" inputMode="numeric" maxLength={2} aria-label="Jour de début" placeholder="jj" value={per.d1} onInput={(e) => setPeriod({ d1: (e.target as HTMLInputElement).value })} />
            <input class="te-dn" inputMode="numeric" maxLength={2} aria-label="Mois de début" placeholder="mm" value={per.m1} onInput={(e) => setPeriod({ m1: (e.target as HTMLInputElement).value })} />
            <span class="muted">au</span>
            <input class="te-dn" inputMode="numeric" maxLength={2} aria-label="Jour de fin" placeholder="jj" value={per.d2} onInput={(e) => setPeriod({ d2: (e.target as HTMLInputElement).value })} />
            <input class="te-dn" inputMode="numeric" maxLength={2} aria-label="Mois de fin" placeholder="mm" value={per.m2} onInput={(e) => setPeriod({ m2: (e.target as HTMLInputElement).value })} />
          </div>
        </div>

        <div class="card te-sec">
          <h2 class="hd">Accessoires</h2>
          {pick('head', HEADS, 'Coiffe')}{pick('face', FACES, 'Visage')}{pick('neck', NECKS, 'Cou')}{pick('hand', HANDS, 'Main')}
          {draft.neck === 'flagscarf' && <div class="my-opts" style="margin-top:8px"><span class="muted small">Couleurs de l’écharpe</span>{[0, 1, 2].map((i) => <input type="color" aria-label={`Couleur ${i + 1} de l’écharpe`} value={flag[i]} onInput={(e) => { const f = [...flag] as [string, string, string]; f[i] = (e.target as HTMLInputElement).value; set({ flag: f }); }} />)}</div>}
        </div>

        <div class="card te-sec">
          <button role="switch" aria-checked={auto} class="te-sw" onClick={() => setAuto(!auto)}><span class="grow">Costumes automatiques</span><span class="switch" /></button>
          <p class="te-note" style="margin-top:6px">Priorité : fête, puis thème perso quand ses conditions sont remplies, puis météo, puis saison.</p>
          <p class="te-note">Confidentialité : la position est lue sur l’appareil, arrondie à 500 m, et rien n’est envoyé pour choisir le thème.</p>
        </div>
      </div>
      <div class="te-fade" />
      <div class="te-bar">
        <button class="glass press te-cancel" onClick={() => setDraft(null)}>Annuler</button>
        <button class="press te-save" disabled={!draft.name.trim()} onClick={onSave}>Enregistrer le thème</button>
      </div>
    </div>
  );
}
