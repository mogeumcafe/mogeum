import { useKv } from '../../db/kv';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { ZONES, ZONE_PRESETS, autoTheme, cleanTheme, zoneById, zoneFor, type ThemeZone, type WeatherLike } from '../../domain/geotheme';
import { Switch } from '../../components/Controls';
import { readCache, readCoords } from '../../services/weather';
import { ThemeEditor, THEME_TEMPLATES, accessoriesOf, presetKind, zoneLine } from './ThemeEditor';
import { useState } from 'preact/hooks';
import { COUNTRIES, ITEMS, country, resolveLook, type CustomAccessory, type Look, type Slot } from '../../domain/wardrobe';

const SLOTS: [Slot, string][] = [['head', 'Sur la tête'], ['face', 'Sur le visage'], ['neck', 'Autour du cou'], ['hand', 'En main']];

export function useCustomAccessory(): CustomAccessory | null { return useKv<CustomAccessory | null>('lemurcustom', null)[0]; }
export function useMyThemes(): ThemeZone[] { return useKv<ThemeZone[]>('mythemes', [])[0]; }
/** Réglage « Costumes automatiques » (kv `autocostumes`, activé par défaut) : à brancher dans les Réglages. */
export function useAutoCostumes(): [boolean, (v: boolean) => void] { return useKv<boolean>('autocostumes', true); }
/**
 * Thème perso à appliquer automatiquement à l'accueil : zone ET conditions, avec la dernière position arrondie et la météo déjà
 * mémorisées (aucune requête réseau, aucune lecture GPS). `null` si le réglage est coupé. À passer en 4e argument de `resolveLook`.
 */
export function useAutoTheme(weather?: WeatherLike | null): ThemeZone | null {
  const [on] = useAutoCostumes(); const themes = useMyThemes();
  if (!on || !themes.length) return null;
  return autoTheme(readCoords(), themes, new Date(), weather ?? readCache(6 * 3_600_000));
}
export function useLook(): [Look, (l: Look) => void] { return useKv<Look>('lemurlook', {}); }

/** Garde-robe perso : un thème par pays et des accessoires, mélangeables. Les fêtes gardent la priorité sur la tête. */
export function Wardrobe() {
  const [look, setLook] = useLook();
  const [mine, setMine] = useKv<ThemeZone[]>('mythemes', []);
  const [draft, setDraft] = useState<ThemeZone | null>(null);
  const [auto, setAuto] = useAutoCostumes(); const [geosearch] = useKv<boolean>('geosearch', false); const [online] = useKv<boolean>('maponline', false);
  const [sim, setSim] = useState<string | null>(null);
  const SIM: [string, string, { lat: number; lon: number } | undefined][] = [['Chez moi', 'home', undefined], ['Madrid', 'madrid', { lat: 40.4168, lon: -3.7038 }], ['Dinan', 'dinan', { lat: 48.455, lon: -2.05 }], ['Tour Eiffel', 'eiffel', { lat: 48.8584, lon: 2.2945 }], ['Tokyo', 'tokyo', { lat: 35.6762, lon: 139.6503 }]];
  const simPos = sim && sim !== 'home' ? SIM.find((x) => x[1] === sim)?.[2] : readCoords();
  const activeTheme = auto ? autoTheme(simPos, mine, new Date(), readCache(6 * 3_600_000)) : null;
  const activeId = activeTheme?.id;
  const r = resolveLook(['gat'], look, mine);
  const c = country(look.country);
  const zone = zoneById(look.geo, mine);
  const [geoMsg, setGeoMsg] = useState('');
  const [saved, setSaved] = useState('');
  function locate() {
    setGeoMsg('');
    if (!navigator.geolocation) { setGeoMsg('Position indisponible sur cet appareil.'); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      const z = zoneFor(p.coords.latitude, p.coords.longitude, mine);
      setLook({ ...look, geo: z?.id });
      setGeoMsg(z ? `Tu es près de : ${z.name}. Seul le nom de la zone est gardé.` : 'Pas de thème pour ce lieu pour l’instant.');
    }, () => setGeoMsg('Position refusée ou introuvable.'), { timeout: 8000, maximumAge: 600000 });
  }
  const custom = useCustomAccessory();
  const activeLook = resolveLook(['gat'], {}, [], activeTheme ?? undefined);
  const hasPos = !!simPos;
  const placeTxt = !auto ? 'Automatique coupé · thème fixe' : sim && sim !== 'home' ? `${SIM.find((x) => x[1] === sim)![0]} · position simulée` : hasPos ? 'Dernière position connue de l’accueil (arrondie)' : 'Position inconnue pour l’instant';
  const addModel = (t: ThemeZone) => { const c = cleanTheme(t); if (c) setMine([...mine, c]); };
  const doSave = () => { if (!draft) return; const c = cleanTheme(draft); if (!c) return; setMine([...mine.filter((x) => x.id !== c.id), c]); setDraft(null); setSaved(c.name); setTimeout(() => setSaved(''), 2600); };
  return (
    <div class="screen scr wardrobe">
      {draft && <ThemeEditor draft={draft} setDraft={setDraft} geosearch={geosearch} online={online} auto={auto} setAuto={setAuto} onSave={doSave} />}
      {saved && <div role="status" class="th-toast">Thème enregistré : {saved}</div>}
      <PageHead title="Garde-robe" sub="Lemur-nim à ton goût" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad" style="text-align:center"><Lemur size={200} costume={r.costume} flag={r.flag} custom={useCustomAccessory()} />{(zone ?? c) && <p class="muted small" style="margin:6px 0 0">« {(zone ?? c)!.line} »</p>}</div>
      <div class="muted tiny" style="margin:2px 4px 0">Réglages › Garde-robe</div>
      <h2 class="hd" style="font-size:30px;line-height:1.1;margin:0 0 10px 2px">Thèmes de lieu</h2>
      <div class="card th-active">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="flex:none"><Lemur size={112} costume={activeLook.costume} flag={activeLook.flag} custom={custom} /></div>
          <div style="flex:1;min-width:0">
            <div class="th-cap">{placeTxt}</div>
            <div class="hd" style="font-size:26px;line-height:1.1;margin-top:2px">{activeTheme?.name ?? 'Classique'}</div>
            <div class="muted" style="font-size:13px;line-height:1.4;margin-top:4px">{activeTheme ? accessoriesOf(activeTheme) : 'Gat, sans accessoire'}</div>
          </div>
        </div>
        <div class="glass th-bubble"><span class="th-cap" style="display:block">Lemur-nim</span>{activeTheme?.line || 'Un café, et on y va.'}</div>
      </div>
      <div class="card th-auto">
        <button role="switch" aria-checked={auto} class="th-sw" onClick={() => setAuto(!auto)}>
          <span class="grow">Choisir le thème selon ma position<span class="muted th-sw-s">Costumes automatiques</span></span><span class="switch" />
        </button>
        <p class="muted" style="font-size:12px;line-height:1.45;margin:0 0 10px">La position est lue sur l’appareil, arrondie à 500 m, puis comparée aux zones de tes thèmes. Rien n’est envoyé pour choisir le thème. Hors zone : thème Classique.</p>
      </div>
      <div class="muted tiny" style="margin:8px 4px 0">Simulateur : si j’étais…</div>
      <div class="hscroll scr" role="group" aria-label="Simuler une position">{SIM.map(([label, id]) => <button class="chip press" aria-pressed={(sim ?? 'home') === id} onClick={() => setSim(id === 'home' ? null : id)}>{label}</button>)}</div>
      <p class="muted small" role="status" style="margin:0 4px">{auto ? (activeTheme ? `Avec cette position, Lemur-nim porte : ${activeTheme.name}.` : 'Avec cette position, aucun de tes thèmes ne s’applique : Lemur-nim reste en classique.') : 'Costumes automatiques coupés : aucun thème ne s’applique tout seul.'} Simulation seulement : rien n’est enregistré.</p>

      <div class="th-h"><h2 class="hd" style="font-size:22px">Mes thèmes</h2><span class="muted" style="font-size:12px">le lieu le plus précis gagne</span></div>
      <div class="th-list">
        {mine.map((t) => (
          <div class="card th-card" style={`border-color:${activeId === t.id ? 'var(--fil)' : 'transparent'};opacity:${t.off ? 0.6 : 1}`}>
            <div style="display:flex;align-items:center;gap:10px">
              <div style="flex:1;min-width:0">
                <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px"><span class="hd" style="font-size:20px;line-height:1.15">{t.name}</span>{activeId === t.id && <span class="on-badge th-here">actif ici</span>}{look.geo === t.id && <span class="on-badge th-here">appliqué</span>}</div>
                <div class="muted" style="font-size:12px;margin-top:2px">{zoneLine(t)}</div>
                <div style="font-size:13px;margin-top:4px">{accessoriesOf(t)}</div>
              </div>
              <button role="switch" aria-checked={!t.off} aria-label={`Activer ${t.name}`} class="th-tog" onClick={() => setMine(mine.map((x) => (x.id === t.id ? { ...x, off: !x.off } : x)))}><span class="switch" /></button>
            </div>
            <div class="th-links">
              <button class="th-link" onClick={() => setDraft(t)}>Modifier ›</button>
              <button class="th-link plain" aria-pressed={look.geo === t.id} onClick={() => setLook({ ...look, geo: look.geo === t.id ? undefined : t.id })}>{look.geo === t.id ? 'Appliqué' : 'Appliquer'}</button>
              <button class="th-link plain" aria-label={`Supprimer ${t.name}`} onClick={() => { setMine(mine.filter((x) => x.id !== t.id)); if (look.geo === t.id) setLook({ ...look, geo: undefined }); }}>Supprimer</button>
            </div>
          </div>
        ))}
        <div class="card th-card" style={`border-color:${!activeTheme ? 'var(--fil)' : 'transparent'}`}>
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:6px"><span class="hd" style="font-size:20px;line-height:1.15">Classique</span>{!activeTheme && <span class="on-badge th-here">actif ici</span>}</div>
          <div class="muted" style="font-size:12px;margin-top:2px">Partout ailleurs · toujours actif</div>
          <div style="font-size:13px;margin-top:4px">Gat, sans accessoire</div>
        </div>
      </div>
      {mine.length === 0 && <p class="muted small">Aucun thème pour l’instant. Crée le tien ou touche un modèle.</p>}
      <button class="press th-new" onClick={() => setDraft({ id: String(Date.now()), name: '', line: '', lat: 0, lng: 0, radiusKm: 0, custom: true })}>Nouveau thème de lieu</button>
      <div class="th-h" style="display:block"><h2 class="hd" style="font-size:22px">Modèles prêts à activer</h2><div class="muted" style="font-size:12px;margin-top:2px">Un toucher les ajoute, tu peux ensuite les modifier à ta façon.</div></div>
      <div class="chips-wrap">
        {ZONE_PRESETS.filter((z) => !mine.some((m) => m.id === 'my-' + z.id)).map((z) => <button class="chip press" onClick={() => addModel({ id: 'my-' + z.id, name: z.name, line: '', lat: z.lat, lng: z.lng, radiusKm: z.radiusKm, head: z.head, hand: z.hand })}><span class="muted" style="font-weight:500">{presetKind(z.id, z.group)}</span>{z.name}</button>)}
        {THEME_TEMPLATES.filter((t) => !mine.some((m) => m.id === t.id)).map((t) => <button class="chip press" onClick={() => addModel(t)}><span class="muted" style="font-weight:500">Modèle</span>{t.name}</button>)}
      </div>
      {geoMsg && <p class="muted small" role="status">{geoMsg}</p>}
      <div class="lbl" style="margin-top:18px">Garde-robe à la main</div>
      <div class="chips-wrap" style="margin-bottom:6px">
        <button class="chip" aria-pressed={!look.geo} onClick={() => setLook({ ...look, geo: undefined })}>Aucun thème de lieu</button>
        {ZONES.map((x) => <button class="chip" aria-pressed={look.geo === x.id} onClick={() => setLook({ ...look, geo: x.id })}>{x.name}</button>)}
      </div>
      <button class="btn btn-secondary small-btn" onClick={locate}>Selon ma position (une fois)</button>
      <p class="muted tiny" style="margin:2px 0 8px">La position est demandée seulement quand tu touches ce bouton, arrondie, et n’est pas conservée : seul le nom de la zone l’est.</p>
      <div class="lbl">Thème de pays</div>
      <div class="chips-wrap">
        <button class="chip" aria-pressed={!look.country} onClick={() => setLook({ ...look, country: undefined })}>Aucun</button>
        {COUNTRIES.map((x) => <button class="chip" aria-pressed={look.country === x.id} onClick={() => setLook({ ...look, country: x.id })}>{x.name}</button>)}
      </div>
      {SLOTS.map(([slot, label]) => (
        <section>
          <div class="lbl">{label}</div>
          <div class="chips-wrap">
            <button class="chip" aria-pressed={!look[slot]} onClick={() => setLook({ ...look, [slot]: undefined })}>{look.country && !look[slot] ? 'Selon le pays' : 'Rien'}</button>
            {ITEMS.filter((i) => i.slot === slot).map((i) => <button class="chip" aria-pressed={look[slot] === i.id} onClick={() => setLook({ ...look, [slot]: i.id })}>{i.name}</button>)}
          </div>
        </section>
      ))}
      <a class="btn btn-secondary" href="#import" style="margin-top:8px">Importer un accessoire SVG</a>
      <p class="muted small note">Les fêtes et la météo gardent la priorité pour la tête et les accessoires saisonniers ; tes lunettes, ton écharpe et ton objet en main restent.</p>
    </div>
  );
}
