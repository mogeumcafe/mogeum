import { useState } from 'preact/hooks';
import { db, dismissDemo, settings } from '../../state';
import { defaultSettings } from '../../db/schema';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { useKv, getKv, setKv } from '../../db/kv';
import { importAll, isPartialBackup, validateBackup } from '../../db/backup';
import { parseImport, TEMPLATES, type ImportResult, type WishItem } from '../../domain/importer';
import { sanitizeSvg, type SafeSvg } from '../../domain/svgsafe';
import { addFav, type FavPlace } from '../../domain/favplaces';
import type { MyRecipe } from '../../domain/myrecipes';
import { addCustomTool, applyProfile, defaultGear, migrateGear, type GearState } from '../../data/gear';
import type { CustomAccessory } from '../../domain/wardrobe';

const SLOTS: [CustomAccessory['slot'], string][] = [['head', 'Sur la tête'], ['neck', 'Autour du cou'], ['hand', 'En main']];

/** Mode import : JSON de données (adresses, recettes, outils, wishlist, profil de moulin, sauvegarde) et SVG pour un accessoire de Lemur-nim. */
export function Import() {
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const [res, setRes] = useState<ImportResult | null>(null);
  const [svg, setSvg] = useState<SafeSvg | null>(null);
  const [slot, setSlot] = useState<CustomAccessory['slot']>('head');
  const [acc, setAcc] = useKv<CustomAccessory | null>('lemurcustom', null);

  function read(raw: string, name = '') {
    setMsg(''); setRes(null); setSvg(null); setText(raw);
    if (/\.svg$/i.test(name) || /^\s*(<\?xml|<svg)/i.test(raw)) { const s = sanitizeSvg(raw); if (s.ok) setSvg(s); else setMsg(s.error); return; }
    const r = parseImport(raw); if (r.ok) setRes(r); else setMsg(r.error);
  }
  async function onFile(e: Event) { const i = e.target as HTMLInputElement; const f = i.files?.[0]; i.value = ''; if (f) read(await f.text(), f.name); }

  async function apply() {
    if (!res || !res.ok) return;
    try {
      if (res.kind === 'favplaces') { let l = await getKv<FavPlace[]>('favplaces', []); for (const x of res.items) l = addFav(l, x.name, x.city); await setKv('favplaces', l); setMsg(`${res.items.length} adresse(s) importée(s).`); }
      else if (res.kind === 'recipes') { const l = await getKv<MyRecipe[]>('myrecipes', []); await setKv('myrecipes', [...l, ...res.items]); setMsg(`${res.items.length} recette(s) ajoutée(s) dans Recettes › Mes recettes.`); }
      else if (res.kind === 'tools') { let g = migrateGear(await getKv<GearState>('gear', defaultGear())); for (const t of res.items) g = addCustomTool(g, t.name, t.cat); await setKv('gear', g); setMsg(`${res.items.length} outil(s) ajouté(s) dans Matériel.`); }
      else if (res.kind === 'wishlist') { const l = await getKv<WishItem[]>('wishlist', []); await setKv('wishlist', [...l, ...res.items]); setMsg(`${res.items.length} paquet(s) ajouté(s) à la wishlist.`); }
      else if (res.kind === 'gear') { if (res.profile.outil !== 'moulin') { setMsg('Seul un profil « moulin » est pris en charge pour l’instant.'); return; } const g = migrateGear(await getKv<GearState>('gear', defaultGear())); await setKv('gear', applyProfile(g, res.profile)); setMsg(`Profil « ${res.profile.modele} » appliqué.`); }
      else if (res.kind === 'backup') {
        const v = validateBackup(res.json); if (!v.ok) { setMsg(v.error); return; }
        const part = isPartialBackup(v.backup);
        if (!confirm(part ? 'Ce fichier ne contient aucune boisson : on ajoute son contenu (matériel, adresses, rappels…) sans rien effacer. Si tu viens d’installer l’app, choisis d’abord « Carnet vide » dans les Réglages pour ne pas mélanger les données de démonstration. Continuer ?' : `Remplacer tout le carnet actuel par cette sauvegarde (${v.backup.entries.length} boissons) ?`)) return;
        await importAll(db, v.backup); dismissDemo(true); settings.value = (await db.settings.get('main')) ?? defaultSettings; setMsg(part ? 'Contenu ajouté, rien n’a été effacé.' : 'Sauvegarde restaurée.');
      }
      setRes(null); setText('');
    } catch { setMsg('Import impossible.'); }
  }
  const summary = !res || !res.ok ? '' : res.kind === 'gear' ? `Profil de moulin « ${res.profile.modele} »` : res.kind === 'backup' ? 'Sauvegarde MOGEUM (complète : remplace le carnet ; sans boisson : s’ajoute sans rien effacer)' : `${res.items.length} ${{ favplaces: 'adresse(s)', recipes: 'recette(s)', tools: 'outil(s)', wishlist: 'paquet(s)' }[res.kind]} prêt(s) à importer`;

  return (
    <div class="screen scr import">
      <PageHead title="Importer" sub="JSON ou SVG" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad">
        <h2>Fichier ou texte</h2>
        <p class="muted small" style="margin:4px 0 8px">Choisis un fichier <b>.json</b> ou <b>.svg</b>, ou colle le contenu. Rien n’est écrit avant ta confirmation.</p>
        <textarea class="code" rows={6} aria-label="Contenu à importer" placeholder={'{ "type": "favplaces", "items": [ … ] }'} value={text} onInput={(e) => read((e.target as HTMLTextAreaElement).value)} />
        <div class="set-actions"><label class="btn btn-secondary grow" style="cursor:pointer">Choisir un fichier<input type="file" accept="application/json,.json,image/svg+xml,.svg" class="sr-only" aria-label="Fichier à importer" onChange={onFile} /></label></div>
        {summary && <div class="advice" style="margin-top:8px"><b>{summary}</b><button class="btn btn-primary small-btn" onClick={apply}>Importer</button></div>}
        {msg && <p class="muted small" role="status" style="margin:8px 0 0">{msg}</p>}
      </div>

      {svg && (
        <div class="card pad">
          <h2>Accessoire de Lemur-nim</h2>
          <p class="muted small" style="margin:4px 0 6px">SVG nettoyé : seules les formes simples sont gardées (pas de script, d’image ni de texte).</p>
          <div style="display:flex;gap:12px;align-items:center;justify-content:center"><Lemur size={150} costume={['gat']} custom={{ markup: svg.markup, viewBox: svg.viewBox, slot }} /></div>
          <div class="hscroll scr chips">{SLOTS.map(([k, n]) => <button class="chip" aria-pressed={slot === k} onClick={() => setSlot(k)}>{n}</button>)}</div>
          <button class="btn btn-primary" style="width:100%;margin-top:8px" onClick={() => { setAcc({ markup: svg.markup, viewBox: svg.viewBox, slot }); setMsg('Accessoire enregistré : il apparaît sur Lemur-nim.'); setSvg(null); setText(''); }}>Utiliser comme accessoire</button>
        </div>
      )}
      {acc && <div class="card pad"><div class="row-between"><div><b>Accessoire importé</b><div class="muted small">{SLOTS.find(([k]) => k === acc.slot)?.[1]}</div></div><button class="btn btn-secondary small-btn" onClick={() => setAcc(null)}>Retirer</button></div></div>}

      <div class="card pad">
        <h2>Modèles à copier</h2>
        <p class="muted small" style="margin:4px 0 8px">Remplis le modèle, enregistre-le en .json (ou colle-le ici). Un profil de moulin et une sauvegarde complète sont reconnus tels quels.</p>
        {(Object.keys(TEMPLATES) as (keyof typeof TEMPLATES)[]).map((k) => (
          <div style="margin-bottom:10px"><div class="row-between"><b>{TEMPLATES[k].title}</b><button class="btn btn-secondary small-btn" onClick={() => { void navigator.clipboard?.writeText(TEMPLATES[k].json); setMsg(`Modèle « ${TEMPLATES[k].title} » copié.`); }}>Copier</button></div>
            <pre class="code-sample">{TEMPLATES[k].json}</pre></div>
        ))}
      </div>
    </div>
  );
}
