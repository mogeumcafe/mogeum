import { fmtTemp } from '../../domain/units';
import { useState } from 'preact/hooks';
import { Peek } from '../../components/Peek';
import { db, now, settings, updateSettings, useLive } from '../../state';
import { useKv } from '../../db/kv';
import { addCustomTool, CUSTOM_CATS, grinderLabel, removeCustomTool, switchGrinder, applyProfile, BASKETS, defaultGear, GEAR_CATS, GRIND_METHODS, GRINDERS, migrateGear, parseProfile, TOOL_DOSES, WATER_TEMPS, type GearState } from '../../data/gear';
import { MILKS } from '../../domain/milk';
import { taskStatus, worstMood } from '../../domain/maintenance';
import { markTask } from '../../db/ops';
import { LemurFace } from '../../components/Lemur';
import { PageHead, Segmented, StepRow, Switch } from '../../components/Controls';

type Tab = 'gear' | 'set' | 'milk' | 'maint';

export function Gear() {
  const [tab, setTab] = useState<Tab>('gear');
  const [raw, setG] = useKv<GearState>('gear', defaultGear());
  const g = migrateGear(raw);
  const tasks = useLive(() => db.tasks.toArray()) ?? [];
  const statuses = tasks.map((t) => taskStatus(t, now.value));
  const mood = worstMood(statuses);
  const late = statuses.filter((s) => s.mood === 'angry').length;
  const own = Object.values(g.own).filter(Boolean).length;
  const sub = { gear: `${own} outils · ${grinderLabel(g)}`, set: 'Préréglés pour ton matériel', milk: `${settings.value.defaultMilk} par défaut`, maint: late ? `${late} en retard` : 'Tout est à jour' }[tab];
  const title = { gear: 'Mon matériel', set: 'Réglages', milk: 'Lait', maint: 'Entretien' }[tab];
  const upd = (p: Partial<GearState>) => setG({ ...g, ...p });
  return (
    <div class="screen scr gear">
      <div class="head-row"><PageHead title={title} sub={sub} back={{ href: '#today', label: 'Aujourd’hui' }} />{tab === 'maint' && <LemurFace mood={mood} size={56} class={mood === 'angry' ? 'shk' : ''} />}</div>
      <Peek min="normal" side="left" />
      <div class="glass period-bar"><Segmented value={tab} onChange={(v) => setTab(v as Tab)} options={[['gear', 'Matériel'], ['set', 'Réglages'], ['milk', 'Lait'], ['maint', 'Entretien']]} /></div>

      {tab === 'gear' && (
        <>
          {GEAR_CATS.map((c) => (
            <section>
              <div class="lbl">{c.title}</div>
              <div class="gear-grid">
                {c.items.map((it) => {
                  const on = !!g.own[it.id];
                  return (
                    <button class={`gear-tile ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => upd({ own: { ...g.own, [it.id]: !on } })}>
                      <span class="tile" style={`width:44px;height:44px;background:${c.color};opacity:${on ? 1 : 0.4}`}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={it.d} /></svg></span>
                      <b>{it.name}</b><span class="small" style={`color:${on ? 'var(--fil-t)' : 'var(--sub)'}`}>{on ? it.sub || 'Je l’ai' : it.sub || 'À ajouter'}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          <div class="lbl">Mon moulin</div>
          <div class="card list">
            {GRINDERS.map(([n, s], i) => (
              <button class="radio-row" role="radio" aria-checked={g.grinder === i} onClick={() => setG(switchGrinder(g, i))}>
                <span class={`radio ${g.grinder === i ? 'on' : ''}`} /><span class="grow">{n}</span><span class="muted small">{s}</span>
              </button>
            ))}
          </div>
          {GRINDERS[g.grinder]?.[0] === 'Autre moulin…' && <input class="my-input" aria-label="Nom de mon moulin" placeholder="Nom de ton moulin" value={g.grinderName ?? ''} onInput={(e) => upd({ grinderName: (e.target as HTMLInputElement).value })} />}
          <p class="muted small note">Les clics sont mémorisés par moulin. Chaque moulin démarre sur des valeurs de départ génériques : les plages ne sont pas propres à un modèle, règle-les à ton goût.</p>
          <div class="lbl">Ma machine</div>
          <input class="my-input" aria-label="Nom de ma machine" placeholder="Sage Bambino Plus" value={g.machineName ?? ''} onInput={(e) => upd({ machineName: (e.target as HTMLInputElement).value })} />
          <p class="muted small note">Change le nom si tu as une autre machine. Les paniers, doses et sorties se règlent dans Réglages.</p>
          <CustomTools g={g} upd={upd} setG={setG} />
        </>
      )}

      {tab === 'set' && <Presets g={g} upd={upd} />}

      {tab === 'milk' && <MilkTab />}

      {tab === 'maint' && (
        <div class="card list">
          {statuses.map((s) => (
            <div class="watch-row pad-x">
              <LemurFace mood={s.mood} class={s.mood === 'angry' ? 'shk' : ''} />
              <span class="grow"><b>{s.task.title}</b><span class="small" style={`color:${s.mood === 'angry' ? 'var(--esp-t)' : s.mood === 'happy' ? 'var(--fil-t)' : 'var(--sub)'}`}>{s.task.where} · {s.label}</span></span>
              <button class={`btn small-btn ${s.mood === 'angry' || s.mood === 'worry' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => markTask(db, s.task.key, s.mood !== 'happy')}>{s.mood === 'happy' ? 'Défaire' : 'Fait'}</button>
            </div>
          ))}
          {statuses.length === 0 && <div class="empty-note">Aucun rappel : charge les données de démo dans les réglages.</div>}
        </div>
      )}
    </div>
  );
}

function MilkTab() {
  const mi = MILKS.find((m) => m.name === settings.value.defaultMilk);
  return (
    <>
      <div class="lbl">Lait par défaut</div>
      <div class="card pad"><div class="chip-wrap">{[...MILKS.map((m) => m.name), 'Sans lait'].map((m) => <button class="chip" aria-pressed={settings.value.defaultMilk === m} onClick={() => updateSettings({ defaultMilk: m })}>{m}</button>)}</div></div>
      <div class="lbl">Réglages conseillés pour {settings.value.defaultMilk}</div>
      <div class="card pad">
        {mi ? <><div class="trio"><div><span class="muted tiny">Température</span><b class="hd">{fmtTemp(mi.tempC, settings.value.tempUnit)}</b></div><div><span class="muted tiny">Texture (Auto)</span><b class="hd">{mi.texture}</b></div><div><span class="muted tiny">Niveau Auto</span><b class="hd">{mi.level}</b></div></div><p class="muted small" style="margin:10px 0 0">{mi.note}</p></> : <p class="muted small" style="margin:0">Pas de lait : aucun réglage de vapeur.</p>}
      </div>
      <div class="lbl">Tous les laits</div>
      <div class="card list">{MILKS.map((m) => <div class="step-row pad-x"><b class="grow">{m.name}</b><span class="muted small">{fmtTemp(m.tempC, settings.value.tempUnit)} · texture {m.texture} · {m.level}</span></div>)}</div>
      <p class="muted small note">Dans Préparer, le type de lait se choisit par recette. « Sans lait » est toujours possible.</p>
    </>
  );
}

function Presets({ g, upd }: { g: GearState; upd: (p: Partial<GearState>) => void }) {
  const [txt, setTxt] = useState('');
  const [msg, setMsg] = useState('');
  const bv = g.baskets[g.basket];
  const setB = (i: 0 | 1, d: number) => { const a: [number, number] = [...bv]; a[i] = Math.max(4, Math.min(60, +(a[i] + d).toFixed(1))); upd({ baskets: { ...g.baskets, [g.basket]: a } }); };
  async function fromFile(e: Event) { const i = e.target as HTMLInputElement; const f = i.files?.[0]; i.value = ''; if (f) setTxt(await f.text()); }
  function apply() { const r = parseProfile(txt); if (!r.ok) { setMsg(r.error); return; } if (r.profile.outil !== 'moulin') { setMsg('Seul un profil « moulin » est pris en charge pour l’instant.'); return; } upd(applyProfile(g, r.profile)); setMsg(`Profil « ${r.profile.modele} » appliqué.`); }
  const exportProfile = () => JSON.stringify({ outil: 'moulin', modele: grinderLabel(g), reglages: Object.fromEntries(Object.entries(g.grind).map(([k, v]) => [k === 'esp' ? 'espresso' : k, v])), unite: 'clics' }, null, 2);
  return (
    <>
      <div class="card pad">
        <div class="row-between"><div><div class="hd h3">{g.machineName?.trim() || 'Sage Bambino Plus'}</div><div class="muted small">Eau 93 °C · pression 9 bars (fixes)</div></div><span class="badge">Préréglé</span></div>
        <div class="muted small label">Panier</div>
        <div class="basket-grid">{BASKETS.map((b) => <button class="chip" aria-pressed={g.basket === b.id} onClick={() => upd({ basket: b.id })}>{b.name}</button>)}</div>
        <StepRow label="Dose" value={`${bv[0]} g`} onDec={() => setB(0, -0.5)} onUp={() => setB(0, 0.5)} />
        <StepRow label="Sortie" sub={`Ratio 1 : ${(bv[1] / bv[0]).toFixed(1).replace('.', ',')}`} value={`${bv[1]} g`} onDec={() => setB(1, -1)} onUp={() => setB(1, 1)} />
        <div class="muted small label">Lait Auto</div>
        <div class="two-seg"><Segmented small value={String(g.autoTemp)} onChange={(v) => upd({ autoTemp: +v })} options={[['0', 'Bas'], ['1', 'Moyen'], ['2', 'Haut']]} /><Segmented small value={String(g.autoTex)} onChange={(v) => upd({ autoTex: +v })} options={[['0', 'Tex. 1'], ['1', 'Tex. 2'], ['2', 'Tex. 3']]} /></div>
      </div>

      <div class="card pad">
        <div class="row-between"><div><div class="hd h3">{grinderLabel(g)}</div><div class="muted small">Mouture par méthode, en clics</div></div><span class="badge muted">À affiner</span></div>
        {GRIND_METHODS.map((m) => <StepRow label={m.name} sub={`plage ${m.range} clics`} value={String(g.grind[m.id])} onDec={() => upd({ grind: { ...g.grind, [m.id]: Math.max(1, g.grind[m.id] - 1) } })} onUp={() => upd({ grind: { ...g.grind, [m.id]: g.grind[m.id] + 1 } })} />)}
      </div>

      <div class="card pad">
        <div class="hd h3">Températures d’eau</div><div class="muted small">Bouilloire réglable ou thermomètre</div>
        {WATER_TEMPS.map((m) => <StepRow label={m.name} value={fmtTemp(g.temps[m.id], settings.value.tempUnit)} wide onDec={() => upd({ temps: { ...g.temps, [m.id]: Math.max(60, g.temps[m.id] - 1) } })} onUp={() => upd({ temps: { ...g.temps, [m.id]: Math.min(100, g.temps[m.id] + 1) } })} />)}
      </div>

      <div class="card pad">
        <div class="hd h3">Dose et ratio par outil</div><div class="muted small">Le volume d’eau se calcule avec le ratio</div>
        {TOOL_DOSES.map((m) => <StepRow label={m.name} sub={`eau ${Math.round(g.doses[m.id] * m.ratio)} ml · 1 : ${m.ratio}`} value={`${g.doses[m.id]} g`} onDec={() => upd({ doses: { ...g.doses, [m.id]: Math.max(2, g.doses[m.id] - 1) } })} onUp={() => upd({ doses: { ...g.doses, [m.id]: g.doses[m.id] + 1 } })} />)}
      </div>

      <div class="card pad">
        <div class="hd h3">Importer un profil</div>
        <p class="muted small" style="margin:4px 0 8px">Pour d’autres outils, colle ou importe un fichier JSON (outil, modèle, réglages, unité).</p>
        <textarea class="code" rows={5} aria-label="Profil JSON" placeholder={'{ "outil": "moulin", "modele": "…", "reglages": { "espresso": 9 }, "unite": "clics" }'} value={txt} onInput={(e) => setTxt((e.target as HTMLTextAreaElement).value)} />
        <div class="set-actions"><label class="btn btn-secondary grow" style="cursor:pointer">Importer un .json<input type="file" accept="application/json,.json" class="sr-only" onChange={fromFile} /></label><button class="btn btn-primary grow" onClick={apply}>Appliquer</button></div>
        <div class="set-actions" style="margin-top:8px"><button class="btn btn-secondary grow" onClick={() => setTxt(exportProfile())}>Exporter mon moulin</button></div>
        {msg && <p class="muted small" role="status" style="margin:8px 0 0">{msg}</p>}
      </div>
      <p class="muted small note">Valeurs de départ indicatives : ajuste-les à ton goût. Jamais de conclusion automatique avec deux essais.</p>
    </>
  );
}

/** Matériel hors catalogue : tout ce qui sort du cadre (siphon, balance connectée, second moulin…). */
function CustomTools({ g, upd, setG }: { g: GearState; upd: (p: Partial<GearState>) => void; setG: (g: GearState) => void }) {
  const [name, setName] = useState(''); const [cat, setCat] = useState(CUSTOM_CATS[4]);
  return (
    <section>
      <div class="lbl">Mon matériel hors catalogue</div>
      {(g.custom ?? []).length > 0 && <div class="card list">{(g.custom ?? []).map((c) => (
        <div class="entry"><div class="entry-row"><span class="grow"><span class="hd entry-name">{c.name}</span><span class="muted small">{c.cat}</span></span>
          <Switch checked={!!g.own[c.id]} onChange={(v) => upd({ own: { ...g.own, [c.id]: v } })} label={`Je possède ${c.name}`} />
          <button class="btn btn-secondary small-btn" aria-label={`Retirer ${c.name}`} onClick={() => setG(removeCustomTool(g, c.id))}>Retirer</button></div></div>
      ))}</div>}
      <div class="out-row"><input aria-label="Nouvel outil" placeholder="Ex. Siphon, Fellow Stagg…" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        <select aria-label="Catégorie de l’outil" value={cat} onChange={(e) => setCat((e.target as HTMLSelectElement).value)}>{CUSTOM_CATS.map((c) => <option value={c}>{c}</option>)}</select></div>
      <button class="btn btn-secondary small-btn" disabled={!name.trim()} onClick={() => { setG(addCustomTool(g, name, cat)); setName(''); }}>Ajouter cet outil</button>
    </section>
  );
}
