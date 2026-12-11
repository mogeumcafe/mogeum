import { settings, settingsOpen, updateSettings, loadDemo, loadEmpty, refreshWeather } from '../../state';
import { ALL_CONTEXT_KEYS, CONTEXTS } from '../../domain/contexts';
import { Segmented, Sheet, Switch } from '../../components/Controls';

/** Réglages minimaux de la première livraison (CLAUDE.md §4.9). */
export function SettingsSheet() {
  const s = settings.value;
  const close = () => { settingsOpen.value = false; };
  return (
    <Sheet open={settingsOpen.value} onClose={close} title="Réglages">
      <div class="hd sheet-title" style="margin-bottom:12px">Réglages</div>
      <div class="set-row"><span class="grow"><b>Thème</b></span><Segmented small value={s.theme} onChange={(v) => updateSettings({ theme: v as typeof s.theme })} options={[['light', 'Clair'], ['dark', 'Sombre'], ['auto', 'Auto']]} /></div>
      <div class="set-row"><span class="grow"><b>Moins de transparence</b><span class="muted small">Surfaces pleines à la place du verre</span></span><Switch checked={s.solid} onChange={(v) => updateSettings({ solid: v })} label="Moins de transparence" /></div>
      <div class="set-row"><span class="grow"><b>Mouvements réduits</b><span class="muted small">Fondus simples, pas d’animations</span></span><Switch checked={s.reduceMotion} onChange={(v) => updateSettings({ reduceMotion: v })} label="Mouvements réduits" /></div>
      <div class="set-row"><span class="grow"><b>Niveau</b></span><Segmented small value={s.level} onChange={(v) => updateSettings({ level: v as typeof s.level })} options={[['guide', 'Guidé'], ['expert', 'Expert']]} /></div>
      <div class="set-row"><span class="grow"><b>Météo réelle</b><span class="muted small">Position arrondie à ~10 km, demandée une fois</span></span><Switch checked={s.weather} onChange={async (v) => { await updateSettings({ weather: v }); refreshWeather(true); }} label="Météo réelle" /></div>
      <div class="set-row"><span class="grow"><b>Contexte (démo)</b><span class="muted small">Forcer fête, météo ou saison</span></span>
        <select aria-label="Contexte" value={s.forcedContext ?? ''} onChange={(e) => updateSettings({ forcedContext: (e.target as HTMLSelectElement).value || undefined })}>
          <option value="">Automatique</option>
          {ALL_CONTEXT_KEYS.map((k) => <option value={k}>{CONTEXTS[k].label}</option>)}
        </select>
      </div>
      <div class="set-actions">
        <button class="btn btn-secondary grow" onClick={loadDemo}>Données de démo</button>
        <button class="btn btn-secondary grow" onClick={loadEmpty}>Carnet vide</button>
      </div>
      <button class="btn btn-primary" style="width:100%;margin-top:10px" onClick={close}>Terminé</button>
    </Sheet>
  );
}
