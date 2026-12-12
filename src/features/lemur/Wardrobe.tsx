import { useKv } from '../../db/kv';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { ZONES, autoTheme, cleanTheme, zoneById, zoneFor, type ThemeZone, type WeatherLike } from '../../domain/geotheme';
import { Switch } from '../../components/Controls';
import { readCache, readCoords } from '../../services/weather';
import { ThemeEditor, THEME_TEMPLATES, themeSummary } from './ThemeEditor';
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
  function locate() {
    setGeoMsg('');
    if (!navigator.geolocation) { setGeoMsg('Position indisponible sur cet appareil.'); return; }
    navigator.geolocation.getCurrentPosition((p) => {
      const z = zoneFor(p.coords.latitude, p.coords.longitude, mine);
      setLook({ ...look, geo: z?.id });
      setGeoMsg(z ? `Tu es près de : ${z.name}. Seul le nom de la zone est gardé.` : 'Pas de thème pour ce lieu pour l’instant.');
    }, () => setGeoMsg('Position refusée ou introuvable.'), { timeout: 8000, maximumAge: 600000 });
  }
  return (
    <div class="screen scr wardrobe">
      <PageHead title="Garde-robe" sub="Lemur-nim à ton goût" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad" style="text-align:center"><Lemur size={200} costume={r.costume} flag={r.flag} custom={useCustomAccessory()} />{(zone ?? c) && <p class="muted small" style="margin:6px 0 0">« {(zone ?? c)!.line} »</p>}</div>
      <div class="lbl">Thème de lieu</div>
      <div class="chips-wrap">
        <button class="chip" aria-pressed={!look.geo} onClick={() => setLook({ ...look, geo: undefined })}>Aucun</button>
        {[...ZONES, ...mine].map((x) => <button class="chip" aria-pressed={look.geo === x.id} onClick={() => setLook({ ...look, geo: x.id })}>{x.name}</button>)}
      </div>
      <button class="btn btn-secondary small-btn" onClick={locate}>Selon ma position (une fois)</button>
      {geoMsg && <p class="muted small" role="status">{geoMsg}</p>}
      <p class="muted tiny" style="margin:2px 0 8px">La position est demandée seulement quand tu touches ce bouton, arrondie, et n’est pas conservée : seul le nom de la zone l’est.</p>
      <section>
        <div class="row-between"><div class="lbl" style="margin:0">Mes thèmes</div><button class="btn btn-secondary small-btn" onClick={() => setDraft({ id: String(Date.now()), name: '', line: '', lat: 0, lng: 0, radiusKm: 0, custom: true })}>Créer un thème</button></div>
        <div class="syrup-row"><span class="grow"><b>Costumes automatiques</b><span class="muted small">Applique tes thèmes de lieu quand la zone et les conditions sont remplies.</span></span><Switch checked={auto} onChange={setAuto} label="Costumes automatiques" /></div>
        <div class="muted tiny" style="margin-top:8px">Simulateur : si j’étais…</div>
        <div class="chips-wrap" role="group" aria-label="Simuler une position">{SIM.map(([label, id]) => <button class="chip" aria-pressed={(sim ?? 'home') === id} onClick={() => setSim(id === 'home' ? null : id)}>{label}</button>)}</div>
        <p class="muted small" role="status">{auto ? (activeTheme ? `Avec cette position, Lemur-nim porte : ${activeTheme.name}.` : 'Avec cette position, aucun de tes thèmes ne s’applique : Lemur-nim reste en classique.') : 'Costumes automatiques coupés : aucun thème ne s’applique tout seul.'} Simulation seulement : rien n’est enregistré.</p>
        {mine.length > 0 && <div class="card list">{mine.map((t) => (
          <div class="entry"><div class="entry-row" style="flex-wrap:wrap"><span class="grow" style="min-width:140px"><span class="hd entry-name">{t.name}</span>{activeId === t.id && <span class="on-badge" style="margin-left:6px">Actif</span>}<span class="muted small" style="display:block">{themeSummary(t)}</span></span>
            <span class="theme-row-actions"><button class="btn btn-secondary small-btn" aria-pressed={look.geo === t.id} onClick={() => setLook({ ...look, geo: look.geo === t.id ? undefined : t.id })}>{look.geo === t.id ? 'Appliqué' : 'Appliquer'}</button>
            <button class="btn btn-secondary small-btn" onClick={() => setDraft(t)}>Modifier</button>
            <button class="btn btn-secondary small-btn" aria-label={`Supprimer ${t.name}`} onClick={() => { setMine(mine.filter((x) => x.id !== t.id)); if (look.geo === t.id) setLook({ ...look, geo: undefined }); }}>Supprimer</button></span></div></div>
        ))}</div>}
        {mine.length === 0 && !draft && <p class="muted small">Aucun thème pour l’instant. Crée le tien ou active un modèle.</p>}
        {draft && <ThemeEditor draft={draft} setDraft={setDraft} geosearch={geosearch} online={online} onSave={() => { const c = cleanTheme(draft); if (!c) return; setMine([...mine.filter((x) => x.id !== c.id), c]); setDraft(null); }} />}
        {!draft && <><div class="muted tiny" style="margin-top:8px">Modèles prêts à activer</div><div class="chips-wrap">{THEME_TEMPLATES.filter((t) => !mine.some((m) => m.id === t.id)).map((t) => <button class="chip" onClick={() => { const c = cleanTheme(t); if (c) setMine([...mine, c]); }}>{t.name}</button>)}</div></>}
      </section>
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
