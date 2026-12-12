import { fmtTemp } from '../../domain/units';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Peek } from '../../components/Peek';
import { db, settings, updateSettings, useLive } from '../../state';
import { saveEntry } from '../../db/ops';
import { gongfuTimes, teaTip, waterMl } from '../../domain/tea';
import { PageHead, Segmented, StepRow } from '../../components/Controls';

export function Tea() {
  const teas = (useLive(() => db.beans.where('family').equals('the').toArray()) ?? []);
  const [selId, setSelId] = useState<number | null>(() => Number(localStorage.getItem('mogeum-tea-id')) || null);
  const tea = teas.find((t) => t.id === selId) ?? teas[0];
  const expert = settings.value.level === 'expert';
  const [temp, setTemp] = useState(90), [dose, setDose] = useState(5), [n, setN] = useState(5);
  const [times, setTimes] = useState<number[]>([]);
  const [rinse, setRinse] = useState(true);
  const [step, setStep] = useState(0);
  const [left, setLeft] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const end = useRef(0);

  useEffect(() => {
    if (!tea) return;
    setTemp(tea.tempC ?? 90); setDose(tea.doseG); setN(Math.max(1, tea.infusions ?? 3));
    setTimes(expert ? gongfuTimes(tea.timeS ?? 180, tea.infusions ?? 3) : [tea.timeS ?? 180]);
    setStep(0); setLeft(null); setSaved(false);
  }, [tea?.id, expert]);

  useEffect(() => {
    if (left === null) return;
    const id = setInterval(() => { const r = Math.max(0, Math.ceil((end.current - performance.now()) / 1000)); setLeft(r); if (r === 0) clearInterval(id); }, 250);
    return () => clearInterval(id);
  }, [left === null]);

  if (!tea) return <div class="screen scr"><PageHead title="Thé" sub="Protocole" /><div class="card pad muted">Ajoute d’abord un thé dans le stock.</div></div>;
  const total = expert ? times.length : 1;
  const cur = times[Math.min(step, times.length - 1)] ?? 180;
  const start = () => { end.current = performance.now() + cur * 1000; setLeft(cur); };
  const next = () => { setStep((s) => Math.min(s + 1, total)); setLeft(null); };
  const setTime = (i: number, d: number) => setTimes((t) => t.map((v, k) => (k === i ? Math.max(5, v + d) : v)));
  const resize = (c: number) => { setN(c); setTimes((t) => (c <= t.length ? t.slice(0, c) : [...t, ...gongfuTimes(tea.timeS ?? 180, c).slice(t.length)])); };
  async function save() {
    await saveEntry(db, { at: Date.now(), drink: tea.name, cat: 'autre', where: 'home', beanId: tea.id, doseG: dose, timeS: times.reduce((a, b) => a + b, 0), note: expert ? `${Math.min(step, total) || total} infusions · ${temp} °C` : `${temp} °C` });
    setSaved(true);
  }
  const done = step >= total;

  return (
    <div class="screen scr tea">
      <PageHead title={tea.name} sub={`Thé · ${tea.type ?? ''}`} back={{ href: '#stock', label: 'Stock' }} />
      <Peek min="normal" />
      <div class="card pad">
        <div class="hscroll scr chips">{teas.map((t) => <button class="chip" aria-pressed={t.id === tea.id} onClick={() => { setSelId(t.id!); localStorage.setItem('mogeum-tea-id', String(t.id)); }}>{t.name}</button>)}</div>
        <Segmented value={settings.value.level} onChange={(v) => updateSettings({ level: v as 'guide' | 'expert' })} options={[['guide', 'Guidé'], ['expert', 'Expert · gongfu']]} />
        <p class="muted small">{teaTip(tea.type)}</p>
        <div class="tea-facts">
          <div><span class="muted tiny">Eau</span><b class="hd">{fmtTemp(temp, settings.value.tempUnit)}</b></div>
          <div><span class="muted tiny">Feuilles</span><b class="hd">{dose} g</b></div>
          <div><span class="muted tiny">Eau (ml)</span><b class="hd">{waterMl(dose, expert ? 20 : 60)}</b></div>
        </div>
        {expert && (<>
          <StepRow label="Température" value={fmtTemp(temp, settings.value.tempUnit)} onDec={() => setTemp(temp - 1)} onUp={() => setTemp(temp + 1)} />
          <StepRow label="Feuilles" value={`${dose} g`} onDec={() => setDose(Math.max(1, dose - 1))} onUp={() => setDose(dose + 1)} />
          <StepRow label="Infusions" value={String(n)} onDec={() => resize(Math.max(1, n - 1))} onUp={() => resize(Math.min(12, n + 1))} />
          <label class="row-between small" style="margin:8px 0"><span>Rincer les feuilles d’abord</span><input type="checkbox" checked={rinse} onChange={(e) => setRinse((e.target as HTMLInputElement).checked)} /></label>
        </>)}
        {!expert && <StepRow label="Temps" value={`${times[0] ?? 180} s`} onDec={() => setTime(0, -10)} onUp={() => setTime(0, 10)} />}
      </div>
      {!done && !saved && <button class="btn btn-secondary" style="width:100%" onClick={save}>Enregistrer sans suivre</button>}
      {!done && (
        <div class="card pad tea-timer">
          <div class="muted small">{expert ? `Infusion ${step + 1} sur ${total}` : 'Infusion'}{expert && rinse && step === 0 ? ' · rince avant' : ''}</div>
          <div class="hd tea-clock" aria-live="off">{left ?? cur} s</div>
          {expert && <div class="row-between small"><button class="btn btn-secondary" onClick={() => setTime(step, -5)}>−5 s</button><span class="muted">{cur} s prévues</span><button class="btn btn-secondary" onClick={() => setTime(step, 5)}>+5 s</button></div>}
          <div class="set-actions">
            {left === null ? <button class="btn btn-primary grow" onClick={start}>Lancer</button> : left > 0 ? <button class="btn btn-secondary grow" onClick={() => setLeft(null)}>Arrêter</button> : <button class="btn btn-primary grow" onClick={next}>{step + 1 >= total ? 'Terminer' : 'Infusion suivante'}</button>}
            {left !== null && left > 0 && <button class="btn btn-secondary" onClick={next}>Passer</button>}
          </div>
        </div>
      )}
      {done && !saved && <div class="card pad"><p>{total} infusion{total > 1 ? 's' : ''} terminée{total > 1 ? 's' : ''}.</p><button class="btn btn-primary" onClick={save}>Enregistrer au carnet</button></div>}
      {saved && <div class="card pad"><b class="hd" style="font-size:22px">Enregistré</b><p class="muted small">Le stock de {tea.name} est à jour.</p><a class="btn btn-secondary" href="#stock">Voir le stock</a></div>}
    </div>
  );
}
