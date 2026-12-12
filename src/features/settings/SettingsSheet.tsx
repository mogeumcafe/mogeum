import { settings, settingsOpen, updateSettings, loadDemo, loadEmpty, refreshWeather, demoDismissed, dismissDemo } from '../../state';
import { ALL_CONTEXT_KEYS, CONTEXTS } from '../../domain/contexts';
import { Segmented, Sheet, Switch } from '../../components/Controls';
import { useAutoCostumes } from '../lemur/Wardrobe';
import { useState } from 'preact/hooks';
import { writeMeta } from '../../domain/backupReminder';
import { experimental, setExperimental } from '../../services/experimental';
import { nowPlayingEnabled, setNowPlayingEnabled } from '../../services/nowplaying';
import { db } from '../../state';
import { downloadBackup, importAll, isPartialBackup, validateBackup } from '../../db/backup';
import { defaultSettings } from '../../db/schema';

/** Réglages minimaux de la première livraison (CLAUDE.md §4.9). */
export function SettingsSheet() {
  const s = settings.value;
  const [autoCos, setAutoCos] = useAutoCostumes();
  const close = () => { settingsOpen.value = false; };
  const [msg, setMsg] = useState('');
  const [npOn, setNpOn] = useState(nowPlayingEnabled());
  async function onImport(e: Event) {
    const input = e.target as HTMLInputElement; const f = input.files?.[0]; input.value = '';
    if (!f) return;
    try {
      const v = validateBackup(JSON.parse(await f.text()));
      if (!v.ok) { setMsg(v.error); return; }
      const part = isPartialBackup(v.backup);
      if (!confirm(part ? 'Ce fichier ne contient aucune boisson : on ajoute son contenu sans rien effacer. Si tu viens d’installer l’app, choisis d’abord « Carnet vide » pour ne pas mélanger les données de démonstration. Continuer ?' : `Remplacer tout le carnet actuel par cette sauvegarde (${v.backup.entries.length} boissons) ?`)) return;
      setMsg('Restauration en cours…');
      await importAll(db, v.backup);
      dismissDemo(true);
      settings.value = (await db.settings.get('main')) ?? defaultSettings;
      setMsg(`Sauvegarde restaurée : ${v.backup.entries.length} boissons.`);
    } catch { setMsg('Fichier illisible.'); }
  }
  return (
    <Sheet open={settingsOpen.value} onClose={close} title="Réglages">
      <div class="hd sheet-title" style="margin-bottom:12px">Réglages</div>
      <div class="set-row"><span class="grow"><b>Langue</b><span class="muted small">Language · l’anglais est une traduction de l’interface, en cours</span></span><Segmented small value={s.lang ?? 'fr'} onChange={(v) => updateSettings({ lang: v as 'fr' | 'en' })} options={[['fr', 'Français'], ['en', 'English']]} /></div>
      <div class="set-row"><span class="grow"><b>Thème</b></span><Segmented small value={s.theme} onChange={(v) => updateSettings({ theme: v as typeof s.theme })} options={[['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']]} /></div>
      <div class="set-row"><span class="grow"><b>Moins de transparence</b><span class="muted small">Surfaces pleines à la place du verre</span></span><Switch checked={s.solid} onChange={(v) => updateSettings({ solid: v })} label="Moins de transparence" /></div>
      <div class="set-row"><span class="grow"><b>Costumes automatiques</b><span class="muted small">Lemur-nim change d’apparence selon tes thèmes de lieu (position et météo déjà mémorisées, rien n’est envoyé).</span></span><Switch checked={autoCos} onChange={setAutoCos} label="Costumes automatiques" /></div>
      <div class="set-row"><span class="grow"><b>Mouvements réduits</b><span class="muted small">Fondus simples, pas d’animations</span></span><Switch checked={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} label="Mouvements réduits" /></div>
      <div class="set-row"><span class="grow"><b>Présence de Lemur-nim</b><span class="muted small">Sobre, normal ou farceur</span></span><Segmented small value={s.presence} onChange={(v) => updateSettings({ presence: v as typeof s.presence })} options={[['sobre', 'Sobre'], ['normal', 'Normal'], ['farceur', 'Farceur']]} /></div>
      <div class="set-row"><span class="grow"><b>Couleur d’accent</b><span class="muted small">Liseré des boutons et icônes</span></span><input type="color" aria-label="Couleur d’accent" class="accent-input" value={s.accent ?? '#ff6a3d'} onInput={(e) => updateSettings({ accent: (e.target as HTMLInputElement).value })} />{s.accent && <button class="btn btn-secondary small-btn" onClick={() => updateSettings({ accent: undefined })}>Par défaut</button>}</div>
      <div class="set-row"><span class="grow"><b>Unité de température</b></span><Segmented small value={s.tempUnit ?? 'c'} onChange={(v) => updateSettings({ tempUnit: v as 'c' | 'f' })} options={[['c', '°C'], ['f', '°F']]} /></div>
      <div class="lbl" style="margin-top:12px">Expérimental (désactivé par défaut)</div>
      <div class="set-row"><span class="grow"><b>Pilule d’état en haut</b><span class="muted small">Minuteur en cours (cold brew…) visible sur tous les écrans, tant que l’app est ouverte.</span></span><Switch checked={experimental.value.pill} onChange={(v) => setExperimental('pill', v)} label="Pilule d’état" /></div>
      <div class="set-row"><span class="grow"><b>Queue de Lemur-nim</b><span class="muted small">Elle passe de temps en temps à l’accueil.</span></span><Switch checked={experimental.value.tail} onChange={(v) => setExperimental('tail', v)} label="Queue de Lemur-nim" /></div>
      <div class="set-row"><span class="grow"><b>Chrono sur l’écran verrouillé</b><span class="muted small">Pendant un chrono, le temps s’affiche dans le lecteur « En lecture » (écran verrouillé, parfois l’îlot). Un son silencieux tourne : il remplace ta musique le temps du chrono. À tester sur ton iPhone.</span></span><Switch checked={npOn} onChange={(v) => { setNowPlayingEnabled(v); setNpOn(v); }} label="Chrono sur l’écran verrouillé" /></div>
      <div class="set-row"><span class="grow"><b>Niveau</b></span><Segmented small value={s.level} onChange={(v) => updateSettings({ level: v as typeof s.level })} options={[['guide', 'Guidé'], ['expert', 'Expert']]} /></div>
      <div class="set-row"><span class="grow"><b>Météo réelle</b><span class="muted small">Position arrondie à ~500 m, demandée une fois ; recharge toute seule toutes les 30 min</span></span><Switch checked={s.weather} onChange={async (v) => { await updateSettings({ weather: v }); refreshWeather(true); }} label="Météo réelle" /></div>
      <div class="set-row"><span class="grow"><b>Contexte (démo)</b><span class="muted small">Forcer fête, météo ou saison</span></span>
        <select aria-label="Contexte" value={s.forcedContext ?? ''} onChange={(e) => updateSettings({ forcedContext: (e.target as HTMLSelectElement).value || undefined })}>
          <option value="">Automatique</option>
          {ALL_CONTEXT_KEYS.map((k) => <option value={k}>{CONTEXTS[k].label}</option>)}
        </select>
      </div>
      <a class="set-row" href="#wrapped" onClick={close}><span class="grow"><b>Ton mois (Wrapped)</b><span class="muted small">Le récap de tes boissons, présenté par Lemur-nim</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#import" onClick={close}><span class="grow"><b>Importer des données</b><span class="muted small">JSON : adresses, recettes, outils, wishlist · SVG : accessoire de Lemur-nim</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#shortcuts" onClick={close}><span class="grow"><b>Raccourcis iPhone</b><span class="muted small">Mini-widgets : noter, sachet, minuteur</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#wardrobe" onClick={close}><span class="grow"><b>Garde-robe de Lemur-nim</b><span class="muted small">Thèmes par pays, accessoires fun</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#custom" onClick={close}><span class="grow"><b>Mes boissons et pâtisseries</b><span class="muted small">Photo, icône ou logo, couleur</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#fetes" onClick={close}><span class="grow"><b>Mes fêtes</b><span class="muted small">Costumes, fonds, dates à ta façon, catalogue</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#stock" onClick={close}><span class="grow"><b>Sachets, thés et sirops</b><span class="muted small">Stock, prix, fiches, photos</span></span><span class="muted">›</span></a>
      <a class="set-row" href="#gear" onClick={close}><span class="grow"><b>Matériel, réglages, lait et entretien</b><span class="muted small">Outils, mouture, températures, rappels</span></span><span class="muted">›</span></a>
      <div class="set-row"><span class="grow"><b>Sauvegarde</b><span class="muted small">Carnet, stocks, réglages et photos en un fichier JSON</span></span></div>
      <div class="set-actions" style="margin-top:0">
        <button class="btn btn-secondary grow" onClick={() => downloadBackup(db).then(() => { writeMeta({ lastBackupAt: Date.now(), snoozedUntil: undefined }, Date.now()); setMsg('Sauvegarde exportée.'); })}>Exporter</button>
        <label class="btn btn-secondary grow" style="cursor:pointer">Importer<input type="file" accept="application/json,.json" class="sr-only" onChange={onImport} /></label>
      </div>
      {msg && <p class="muted small" role="status" style="margin:8px 4px 0">{msg}</p>}
      {demoDismissed.value && <p class="muted small" style="margin:8px 4px 0">Mode perso : pour repartir à neuf, « Carnet vide », puis « Importer » ton fichier perso (<code>perso/mogeum-perso.json</code>).</p>}
      <div class="set-actions">
        {!demoDismissed.value && <button class="btn btn-secondary grow" onClick={() => { if (confirm('Remplacer le carnet par des données de démonstration ?')) void loadDemo(); }}>Données de démo</button>}
        <button class="btn btn-secondary grow" onClick={() => { if (confirm('Tout effacer : carnet, stocks, matériel, fêtes perso et photos ? Pense à exporter avant.')) void loadEmpty(); }}>Carnet vide</button>
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:10px" onClick={close}>Terminé</button>
    </Sheet>
  );
}
