import { useKv } from '../../db/kv';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { ZONES, cleanTheme, zoneById, zoneFor, type ThemeZone } from '../../domain/geotheme';
import { useState } from 'preact/hooks';
import { COUNTRIES, ITEMS, country, resolveLook, type CustomAccessory, type Look, type Slot } from '../../domain/wardrobe';

const SLOTS: [Slot, string][] = [['head', 'Sur la tête'], ['face', 'Sur le visage'], ['neck', 'Autour du cou'], ['hand', 'En main']];

export function useCustomAccessory(): CustomAccessory | null { return useKv<CustomAccessory | null>('lemurcustom', null)[0]; }
export function useMyThemes(): ThemeZone[] { return useKv<ThemeZone[]>('mythemes', [])[0]; }
export function useLook(): [Look, (l: Look) => void] { return useKv<Look>('lemurlook', {}); }

/** Garde-robe perso : un thème par pays et des accessoires, mélangeables. Les fêtes gardent la priorité sur la tête. */
export function Wardrobe() {
  const [look, setLook] = useLook();
  const [mine, setMine] = useKv<ThemeZone[]>('mythemes', []);
  const [draft, setDraft] = useState<ThemeZone | null>(null);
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
      <div class="hscroll scr chips">
        <button class="chip" aria-pressed={!look.geo} onClick={() => setLook({ ...look, geo: undefined })}>Aucun</button>
        {[...ZONES, ...mine].map((x) => <button class="chip" aria-pressed={look.geo === x.id} onClick={() => setLook({ ...look, geo: x.id })}>{x.name}</button>)}
      </div>
      <button class="btn btn-secondary small-btn" onClick={locate}>Selon ma position (une fois)</button>
      {geoMsg && <p class="muted small" role="status">{geoMsg}</p>}
      <p class="muted tiny" style="margin:2px 0 8px">La position est demandée seulement quand tu touches ce bouton, arrondie, et n’est pas conservée : seul le nom de la zone l’est.</p>
      <section>
        <div class="row-between"><div class="lbl" style="margin:0">Mes thèmes</div><button class="btn btn-secondary small-btn" onClick={() => setDraft({ id: String(Date.now()), name: '', line: '', lat: 0, lng: 0, radiusKm: 0, custom: true })}>Créer un thème</button></div>
        {mine.length > 0 && <div class="card list">{mine.map((t) => (
          <div class="entry"><div class="entry-row"><span class="grow"><span class="hd entry-name">{t.name}</span><span class="muted small">{t.radiusKm > 0 ? `Auto autour de ta position enregistrée (${t.radiusKm} km)` : 'Choix manuel'}</span></span>
            <button class="btn btn-secondary small-btn" onClick={() => setLook({ ...look, geo: t.id })}>Appliquer</button>
            <button class="btn btn-secondary small-btn" onClick={() => setDraft(t)}>Modifier</button>
            <button class="btn btn-secondary small-btn" aria-label={`Supprimer ${t.name}`} onClick={() => { setMine(mine.filter((x) => x.id !== t.id)); if (look.geo === t.id) setLook({ ...look, geo: undefined }); }}>Supprimer</button></div></div>
        ))}</div>}
        {draft && <ThemeEditor draft={draft} setDraft={setDraft} onSave={() => { const c = cleanTheme(draft); if (!c) return; setMine([...mine.filter((x) => x.id !== c.id), c]); setLook({ ...look, geo: c.id }); setDraft(null); }} />}
      </section>
      <div class="lbl">Thème de pays</div>
      <div class="hscroll scr chips">
        <button class="chip" aria-pressed={!look.country} onClick={() => setLook({ ...look, country: undefined })}>Aucun</button>
        {COUNTRIES.map((x) => <button class="chip" aria-pressed={look.country === x.id} onClick={() => setLook({ ...look, country: x.id })}>{x.name}</button>)}
      </div>
      {SLOTS.map(([slot, label]) => (
        <section>
          <div class="lbl">{label}</div>
          <div class="hscroll scr chips">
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

const HEADS = ITEMS.filter((i) => i.slot === 'head'), FACES = ITEMS.filter((i) => i.slot === 'face'), NECKS = ITEMS.filter((i) => i.slot === 'neck'), HANDS = ITEMS.filter((i) => i.slot === 'hand');

/** Éditeur de thème perso : nom, phrase, un accessoire par emplacement, couleurs d'écharpe, lieu facultatif. */
function ThemeEditor({ draft, setDraft, onSave }: { draft: ThemeZone; setDraft: (t: ThemeZone | null) => void; onSave: () => void }) {
  const [msg, setMsg] = useState('');
  const set = (p: Partial<ThemeZone>) => setDraft({ ...draft, ...p });
  const pick = (slot: 'head' | 'face' | 'neck' | 'hand', list: typeof HEADS) => (
    <div><div class="muted tiny">{{ head: 'Sur la tête', face: 'Visage', neck: 'Cou', hand: 'En main' }[slot]}</div>
      <div class="hscroll scr chips"><button class="chip" aria-pressed={!draft[slot]} onClick={() => set({ [slot]: undefined })}>Rien</button>
        {list.map((i) => <button class="chip" aria-pressed={draft[slot] === i.id} onClick={() => set({ [slot]: i.id })}>{i.name}</button>)}</div></div>
  );
  const flag = draft.flag ?? ['#E8456B', '#FFFFFF', '#3D9BFF'];
  return (
    <div class="card pad my-editor">
      <input class="my-input" aria-label="Nom du thème" placeholder="Nom (ex. Chez moi, Lyon, Vacances)" maxLength={30} value={draft.name} onInput={(e) => set({ name: (e.target as HTMLInputElement).value })} />
      <input class="my-input" aria-label="Phrase de Lemur-nim" placeholder="Sa phrase (facultatif)" maxLength={90} value={draft.line} onInput={(e) => set({ line: (e.target as HTMLInputElement).value })} />
      {pick('head', HEADS)}{pick('face', FACES)}{pick('neck', NECKS)}{pick('hand', HANDS)}
      {draft.neck === 'flagscarf' && <div class="my-opts"><span class="muted small">Couleurs de l’écharpe</span>{[0, 1, 2].map((i) => <input type="color" aria-label={`Couleur ${i + 1} de l’écharpe`} value={flag[i]} onInput={(e) => { const f = [...flag] as [string, string, string]; f[i] = (e.target as HTMLInputElement).value; set({ flag: f }); }} />)}</div>}
      <div class="muted tiny">Lieu (facultatif) : le thème s’active tout seul quand tu touches « Selon ma position » près de ce lieu.</div>
      <div class="my-opts">
        <button class="btn btn-secondary small-btn" onClick={() => { if (!navigator.geolocation) { setMsg('Position indisponible.'); return; } navigator.geolocation.getCurrentPosition((p) => { set({ lat: p.coords.latitude, lng: p.coords.longitude, radiusKm: draft.radiusKm || 5 }); setMsg('Lieu enregistré, arrondi à ~1 km.'); }, () => setMsg('Position refusée ou introuvable.'), { timeout: 8000 }); }}>Placer ici (ma position)</button>
        {draft.radiusKm > 0 && [3, 25, 100].map((r) => <button class="chip" aria-pressed={draft.radiusKm === r} onClick={() => set({ radiusKm: r })}>{r} km</button>)}
        {draft.radiusKm > 0 && <button class="btn btn-secondary small-btn" onClick={() => set({ lat: 0, lng: 0, radiusKm: 0 })}>Retirer le lieu</button>}
      </div>
      {msg && <p class="muted small" role="status">{msg}</p>}
      <div class="detail-actions"><button class="btn btn-secondary small-btn" onClick={() => setDraft(null)}>Annuler</button><button class="btn btn-primary small-btn" disabled={!draft.name.trim()} onClick={onSave}>Enregistrer le thème</button></div>
    </div>
  );
}
