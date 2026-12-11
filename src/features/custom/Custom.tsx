import { useState } from 'preact/hooks';
import { Peek } from '../../components/Peek';
import { identities, ICONS, FAMILY_COLORS, idKey, toDataUrl, type Identity } from '../../domain/identity';
import { setKv } from '../../db/kv';
import { PageHead, Segmented, Switch } from '../../components/Controls';
import { IdentityTile } from '../../components/IdentityTile';

const blank = (): Identity => ({ name: '', kind: 'drink', cat: 'latte', color: 'lat', mode: 'icon', icon: '☕' });
const CATS: [Identity['cat'], string][] = [['latte', 'Latte'], ['espresso', 'Espresso'], ['filtre', 'Filtre'], ['autre', 'Thé, autre']];

export function Custom() {
  const all = identities.value;
  const list = Object.values(all);
  const [edit, setEdit] = useState<Identity | null>(null);
  const [orig, setOrig] = useState('');
  const persist = (next: Record<string, Identity>) => setKv('identities', next);
  const save = async (i: Identity) => {
    const next = { ...all }; if (orig && idKey(orig) !== idKey(i.name)) delete next[idKey(orig)];
    next[idKey(i.name)] = { ...i, name: i.name.trim() }; await persist(next); setEdit(null);
  };
  const remove = async (i: Identity) => { const next = { ...all }; delete next[idKey(i.name)]; await persist(next); setEdit(null); };
  async function onFile(e: Event, mode: 'photo' | 'logo') {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f || !edit) return;
    setEdit({ ...edit, mode, image: await toDataUrl(f, mode === 'photo' ? 480 : 320) });
  }

  if (edit) {
    const set = (p: Partial<Identity>) => setEdit({ ...edit, ...p });
    return (
      <div class="screen scr custom">
        <PageHead title={orig ? 'Modifier' : 'Nouvelle boisson'} back={{ href: '#custom', label: 'Mes boissons' }} />
        <div class="card pad">
          <div style="display:flex;justify-content:center;margin-bottom:10px"><IdentityTile name={edit.name || '·'} iced={false} color={edit.color} size={96} /></div>
          <label class="field edit"><span class="muted tiny">Nom (celui qui apparaît dans le carnet)</span><input value={edit.name} placeholder="Ex. Latte sakura, Cookie maison" onInput={(e) => set({ name: (e.target as HTMLInputElement).value })} /></label>
          <Segmented value={edit.kind} onChange={(v) => set({ kind: v as Identity['kind'] })} options={[['drink', 'Boisson'], ['pastry', 'Pâtisserie']]} />
          <div class="lbl">Famille</div>
          <div class="hscroll scr chips">{CATS.map(([k, n]) => <button class="chip" aria-pressed={edit.cat === k} onClick={() => set({ cat: k })}>{n}</button>)}</div>
          <div class="lbl">Couleur</div>
          <div class="color-row">
            {FAMILY_COLORS.map(([k, n]) => <button class="swatch" aria-label={n} aria-pressed={edit.color === k} style={`background:var(--${k})`} onClick={() => set({ color: k })} />)}
            <input type="color" aria-label="Couleur libre" value={edit.color.startsWith('#') ? edit.color : '#ff8a5c'} onInput={(e) => set({ color: (e.target as HTMLInputElement).value })} />
          </div>
          <div class="lbl">Identité</div>
          <Segmented value={edit.mode} onChange={(v) => set({ mode: v as Identity['mode'] })} options={[['icon', 'Icône'], ['photo', 'Photo'], ['logo', 'Logo']]} />
          {edit.mode === 'icon' && <div class="icon-grid">{ICONS.map((ic) => <button class="icon-btn" aria-label={`Icône ${ic}`} aria-pressed={edit.icon === ic} onClick={() => set({ icon: ic })}>{ic}</button>)}</div>}
          {edit.mode === 'photo' && <label class="btn btn-secondary" style="cursor:pointer;margin-top:8px">{edit.image ? 'Changer la photo' : 'Choisir une photo'}<input type="file" accept="image/*" class="sr-only" onChange={(e) => onFile(e, 'photo')} /></label>}
          {edit.mode === 'logo' && <>
            <label class="btn btn-secondary" style="cursor:pointer;margin-top:8px">{edit.image ? 'Changer le logo' : 'Importer un logo (image ou SVG)'}<input type="file" accept="image/*,.svg" class="sr-only" onChange={(e) => onFile(e, 'logo')} /></label>
            <div class="syrup-row"><span class="grow"><b>Monochrome</b><span class="muted small">Blanc sur la couleur choisie</span></span><Switch checked={!!edit.mono} onChange={(v) => set({ mono: v })} label="Monochrome" /></div>
          </>}
          <div class="set-actions">
            {orig && <button class="btn btn-secondary" onClick={() => remove(edit)}>Supprimer</button>}
            <button class="btn btn-secondary" onClick={() => setEdit(null)}>Annuler</button>
            <button class="btn btn-primary grow" disabled={!edit.name.trim()} onClick={() => save(edit)}>Enregistrer</button>
          </div>
        </div>
      </div>
    );
  }
  return (
    <div class="screen scr custom">
      <PageHead title="Mes boissons" sub="Photo, icône ou logo" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <Peek min="normal" />
      <div class="card list">
        {list.length === 0 && <div class="step-row pad-x muted small">Rien ici pour l’instant. Crée ta première boisson ou pâtisserie.</div>}
        {list.map((i) => (
          <button class="entry-row" onClick={() => { setOrig(i.name); setEdit(i); }}>
            <IdentityTile name={i.name} iced={false} color={i.color} />
            <span class="grow"><span class="hd entry-name">{i.name}</span><span class="muted small">{i.kind === 'pastry' ? 'Pâtisserie' : 'Boisson'}</span></span>
          </button>
        ))}
      </div>
      <button class="btn btn-primary" style="margin-top:12px" onClick={() => { setOrig(''); setEdit(blank()); }}>Ajouter une boisson ou une pâtisserie</button>
    </div>
  );
}
