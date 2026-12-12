import { useEffect, useRef, useState } from 'preact/hooks';
import { db, extraction, useLive } from '../../state';
import { buildEntry, defaultBean, findSyrup } from '../../domain/prepare';
import { saveEntry } from '../../db/ops';
import { fmtChrono, timeVerdict } from '../../domain/chrono';
import { useWakeLock } from '../../components/wakeLock';
import { getKv } from '../../db/kv';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { useNowPlaying } from '../../services/nowplaying';
import { fmtClock } from '../../domain/nowplaying';

/** Mode focus : décor en retrait, grands chiffres, chrono lisible, pas de mascotte. */
export function Extraction() {
  const st = extraction.value;
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const [ms, setMs] = useState(0);
  const [run, setRun] = useState(false);
  const [saved, setSaved] = useState(false);
  const [realYield, setRealYield] = useState('');
  const t0 = useRef(0);
  useWakeLock(!!st);
  useNowPlaying(run, st?.pick.name ?? 'Extraction', fmtClock(Math.floor(ms / 1000)));

  useEffect(() => { if (st) { setMs(0); setRun(false); setSaved(false); setRealYield(''); } }, [st]);
  useEffect(() => {
    if (!run) return;
    t0.current = performance.now() - ms;
    const id = setInterval(() => setMs(performance.now() - t0.current), 100);
    return () => clearInterval(id);
  }, [run]);

  if (!st) return null;
  const sec = ms / 1000;
  const verdict = timeVerdict(sec);
  const close = () => { setRun(false); extraction.value = null; };
  async function save() {
    setRun(false);
    try { localStorage.removeItem('mogeum-draft'); } catch { /* indisponible */ }
    const e = buildEntry(st!, beans.find((b) => b.id === st!.beanId) ?? defaultBean(beans, st!.dose), findSyrup(syrups, st!.pick.syrup), Date.now());
    e.timeS = Math.round(sec);
    const y = parseFloat(realYield.replace(',', '.')); if (Number.isFinite(y) && y > 0 && y < 400) e.yieldG = y; // sortie pesée, sinon la sortie visée
    const g = migrateGear(await getKv<GearState>('gear', defaultGear())); if (e.cat !== 'filtre' && e.cat !== 'autre') e.basket = g.basket;
    await saveEntry(db, e);
    setSaved(true);
    setTimeout(close, 900);
  }
  return (
    <div class="focus" role="dialog" aria-modal="true" aria-label="Extraction">
      <div class="muted small">Extraction · {st.pick.name}</div>
      <div class="focus-time hd" aria-live="off">{fmtChrono(ms)}</div>
      <div class="focus-verdict" data-v={verdict.kind}>{run || ms > 0 ? verdict.label : 'Cible 25 – 30 s'}</div>
      <div class="focus-facts">
        <div><span class="muted tiny">Dose</span><b class="hd">{st.dose} g</b></div>
        <div><span class="muted tiny">Sortie visée</span><b class="hd">{st.yieldG} g</b></div>
        <div><span class="muted tiny">Mouture</span><b class="hd">{st.grind}</b></div>
      </div>
      {!run && ms > 0 && !saved && <label class="edit-field" style="width:100%;max-width:380px"><span class="muted small">Sortie pesée (g), facultatif : sinon la sortie visée est gardée</span><input type="text" inputMode="decimal" aria-label="Sortie pesée" value={realYield} onInput={(ev) => setRealYield((ev.target as HTMLInputElement).value)} /></label>}
      <div class="focus-actions">
        {!saved && <button class="btn btn-secondary" onClick={close}>Annuler</button>}
        {!run && ms === 0 && <button class="btn btn-primary grow" onClick={() => setRun(true)}>Démarrer</button>}
        {run && <button class="btn btn-primary grow" onClick={() => setRun(false)}>Arrêter</button>}
        {!run && ms > 0 && !saved && <><button class="btn btn-secondary" onClick={() => setMs(0)}>Remettre à zéro</button><button class="btn btn-primary grow" onClick={save}>Enregistrer</button></>}
        {saved && <div class="hd" style="font-size:26px;margin:auto">Enregistré</div>}
      </div>
    </div>
  );
}
