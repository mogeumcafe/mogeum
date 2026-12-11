import { useState } from 'preact/hooks';
import { settings, updateSettings } from '../../state';
import { PageHead, Segmented, StepRow, Switch } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { BGS, COSTUMES, DRINKS, FETE_CATALOG, FXS } from '../../data/fetes';
import type { Costume } from '../../domain/contexts';
import type { CustomFete } from '../../domain/types';

const BUILTIN: [string, string][] = [['noel', 'Noël'], ['valentin', 'Saint-Valentin'], ['paques', 'Pâques'], ['halloween', 'Halloween'], ['black', 'Black Friday'], ['scolaires', 'Vacances scolaires'], ['ramadan', 'Ramadan'], ['aid', 'Aïd'], ['anniv', 'Anniversaires']];
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const WEEKDAYS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const NTH = [[1, '1er'], [2, '2e'], [3, '3e'], [4, '4e'], [5, 'dernier']] as const;

const blank = (): CustomFete => ({ id: '', name: '', kind: 'fixed', month: 0, day: 1, lead: 3, costume: 'party', fx: 'stars', bg: 0, picks: ['Latte', 'Chai latte', 'Espresso'], enabled: true });

function describeFete(f: CustomFete): string {
  if (f.kind === 'weekday') return `${NTH.find((n) => n[0] === f.nth)?.[1] ?? ''} ${WEEKDAYS[f.weekday ?? 0]} de ${MONTHS[f.month]}`;
  if (f.kind === 'range') return `Du ${f.day} ${MONTHS[f.month]} au ${f.endDay} ${MONTHS[f.endMonth ?? f.month]}`;
  return `Chaque ${f.day} ${MONTHS[f.month]}`;
}

export function Fetes() {
  const s = settings.value;
  const mine = s.customFetes ?? [];
  const off = s.fetesOff ?? [];
  const [edit, setEdit] = useState<CustomFete | null>(null);
  const save = (f: CustomFete) => { updateSettings({ customFetes: f.id && mine.some((m) => m.id === f.id) ? mine.map((m) => (m.id === f.id ? f : m)) : [...mine, { ...f, id: f.id || String(Date.now()) }] }); setEdit(null); };
  const toggleBuiltin = (k: string, on: boolean) => updateSettings({ fetesOff: on ? off.filter((x) => x !== k) : [...off, k] });
  const num = (v: string, d: number) => { const n = parseInt(v, 10); return Number.isFinite(n) ? n : d; };

  if (edit) {
    const set = (p: Partial<CustomFete>) => setEdit({ ...edit, ...p });
    const bg = BGS[edit.bg % BGS.length];
    const setPick = (i: number, name: string) => set({ picks: edit.picks.map((p, k) => (k === i ? name : p)) });
    return (
      <div class="screen scr fetes">
        <PageHead title={edit.id ? 'Modifier la fête' : 'Nouvelle fête'} back={{ href: '#fetes', label: 'Mes fêtes' }} />
        <div class="card pad">
          <label class="field edit"><span class="muted tiny">Nom</span><input value={edit.name} placeholder="Ex. Anniversaire de Léa" onInput={(e) => set({ name: (e.target as HTMLInputElement).value })} /></label>
          <div class="lbl">Type de date</div>
          <Segmented value={edit.kind} onChange={(v) => set({ kind: v as CustomFete['kind'] })} options={[['fixed', 'Chaque année'], ['range', 'Période'], ['weekday', 'Jour de semaine']]} />
          <div class="date-row">
            {edit.kind === 'weekday' && <><select aria-label="Rang" value={edit.nth ?? 1} onChange={(e) => set({ nth: num((e.target as HTMLSelectElement).value, 1) })}>{NTH.map((n) => <option value={n[0]}>{n[1]}</option>)}</select>
              <select aria-label="Jour de la semaine" value={edit.weekday ?? 0} onChange={(e) => set({ weekday: num((e.target as HTMLSelectElement).value, 0) })}>{WEEKDAYS.map((w, i) => <option value={i}>{w}</option>)}</select><span class="muted small">de</span></>}
            {edit.kind !== 'weekday' && <input aria-label="Jour" type="number" min="1" max="31" value={edit.day} onInput={(e) => set({ day: num((e.target as HTMLInputElement).value, 1) })} />}
            <select aria-label="Mois" value={edit.month} onChange={(e) => set({ month: num((e.target as HTMLSelectElement).value, 0) })}>{MONTHS.map((m, i) => <option value={i}>{m}</option>)}</select>
            {edit.kind === 'range' && <><span class="muted small">au</span><input aria-label="Jour de fin" type="number" min="1" max="31" value={edit.endDay ?? edit.day} onInput={(e) => set({ endDay: num((e.target as HTMLInputElement).value, 1) })} />
              <select aria-label="Mois de fin" value={edit.endMonth ?? edit.month} onChange={(e) => set({ endMonth: num((e.target as HTMLSelectElement).value, 0) })}>{MONTHS.map((m, i) => <option value={i}>{m}</option>)}</select></>}
          </div>
          <StepRow label="Prévenir à l’avance" sub="jours avant la date" value={`${edit.lead} j`} onDec={() => set({ lead: Math.max(0, edit.lead - 1) })} onUp={() => set({ lead: Math.min(14, edit.lead + 1) })} />
          <div class="lbl">Costume de Lemur-nim</div>
          <div class="fete-preview" style={`background:linear-gradient(135deg,${bg.light[0]},${bg.light[1]})`}><Lemur size={110} costume={[edit.costume as Costume]} /></div>
          <div class="hscroll scr chips">{COSTUMES.map((c) => <button class="chip" aria-pressed={edit.costume === c.id} onClick={() => set({ costume: c.id })}>{c.name}</button>)}</div>
          <div class="lbl">Fond</div>
          <div class="hscroll scr chips">{BGS.map((b, i) => <button class="chip" aria-pressed={edit.bg === i} onClick={() => set({ bg: i })}>{b.name}</button>)}</div>
          <div class="lbl">Animation</div>
          <div class="hscroll scr chips">{FXS.map((f) => <button class="chip" aria-pressed={edit.fx === f.id} onClick={() => set({ fx: f.id })}>{f.name}</button>)}</div>
          <div class="lbl">3 boissons suggérées</div>
          {[0, 1, 2].map((i) => <select class="full-select" aria-label={`Boisson ${i + 1}`} value={edit.picks[i]} onChange={(e) => setPick(i, (e.target as HTMLSelectElement).value)}>{DRINKS.map((d) => <option>{d.name}</option>)}</select>)}
          <div class="set-actions">
            <button class="btn btn-secondary" onClick={() => setEdit(null)}>Annuler</button>
            <button class="btn btn-primary grow" disabled={!edit.name.trim()} onClick={() => save({ ...edit, name: edit.name.trim() })}>Enregistrer</button>
          </div>
        </div>
      </div>
    );
  }

  const bdays = s.birthdays;
  return (
    <div class="screen scr fetes">
      <PageHead title="Mes fêtes" sub="Costumes, fonds et suggestions" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="lbl">Mes fêtes</div>
      <div class="card list">
        {mine.length === 0 && <div class="step-row pad-x muted small">Aucune fête perso. Ajoute-en une ou pars du catalogue.</div>}
        {mine.map((f) => (
          <div class="step-row pad-x">
            <button class="grow linkbtn" onClick={() => setEdit(f)}><b>{f.name}</b><span class="muted small">{describeFete(f)}</span></button>
            <Switch checked={f.enabled} onChange={(v) => updateSettings({ customFetes: mine.map((m) => (m.id === f.id ? { ...m, enabled: v } : m)) })} label={`Activer ${f.name}`} />
            <button class="sb" aria-label={`Supprimer ${f.name}`} onClick={() => { if (confirm(`Supprimer « ${f.name} » ?`)) updateSettings({ customFetes: mine.filter((m) => m.id !== f.id) }); }}>×</button>
          </div>
        ))}
      </div>
      <button class="btn btn-primary" style="margin:10px 0" onClick={() => setEdit(blank())}>Ajouter une fête</button>

      <div class="lbl">Catalogue prêt à activer</div>
      <div class="hscroll scr chips">
        {FETE_CATALOG.filter((c) => !mine.some((m) => m.name === c.name)).map((c) => <button class="chip" onClick={() => save({ ...c, id: '', enabled: true })}>+ {c.name}</button>)}
      </div>

      <div class="lbl">Fêtes intégrées</div>
      <div class="card list">
        {BUILTIN.map(([k, name]) => <div class="step-row pad-x"><b class="grow">{name}</b><Switch checked={!off.includes(k)} onChange={(v) => toggleBuiltin(k, v)} label={name} /></div>)}
      </div>

      <div class="lbl">Dates à ta façon</div>
      <div class="card list">
        <StepRow label="Ramadan" sub="décalage en jours" value={`${s.ramadanOffset > 0 ? '+' : ''}${s.ramadanOffset}`} onDec={() => updateSettings({ ramadanOffset: s.ramadanOffset - 1 })} onUp={() => updateSettings({ ramadanOffset: s.ramadanOffset + 1 })} />
        <StepRow label="Aïd" sub="décalage en jours" value={`${s.eidOffset > 0 ? '+' : ''}${s.eidOffset}`} onDec={() => updateSettings({ eidOffset: s.eidOffset - 1 })} onUp={() => updateSettings({ eidOffset: s.eidOffset + 1 })} />
        {bdays.map((b, i) => (
          <div class="step-row pad-x">
            <b class="grow">Anniversaire</b>
            <input class="mini-num" aria-label={`Jour anniversaire ${i + 1}`} type="number" min="1" max="31" value={b.d} onInput={(e) => updateSettings({ birthdays: bdays.map((x, k) => (k === i ? { ...x, d: num((e.target as HTMLInputElement).value, x.d) } : x)) })} />
            <select aria-label={`Mois anniversaire ${i + 1}`} value={b.m} onChange={(e) => updateSettings({ birthdays: bdays.map((x, k) => (k === i ? { ...x, m: num((e.target as HTMLSelectElement).value, x.m) } : x)) })}>{MONTHS.map((m, k) => <option value={k}>{m}</option>)}</select>
            <button class="sb" aria-label="Retirer cet anniversaire" onClick={() => updateSettings({ birthdays: bdays.filter((_, k) => k !== i) })}>×</button>
          </div>
        ))}
        <div class="step-row pad-x"><button class="btn btn-secondary" onClick={() => updateSettings({ birthdays: [...bdays, { d: 1, m: 0 }] })}>Ajouter un anniversaire</button></div>
      </div>
    </div>
  );
}
