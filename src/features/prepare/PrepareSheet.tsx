import { fmtTemp } from '../../domain/units';
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { db, extraction, now, prepareOpen, settings, updateSettings, useLive, weather } from '../../state';
import { resolveContext } from '../../domain/context';
import { MILKS, NO_MILK, milkInfo } from '../../domain/milk';
import { buildEntry, defaultBean, findSyrup, initialPrepare, nextInVisit, ratioOf, readDraft, type PrepareState } from '../../domain/prepare';
import { groupPlaces } from '../../domain/places';
import { placeSuggestions, type FavPlace } from '../../domain/favplaces';
import { identities } from '../../domain/identity';
import { saveEntry } from '../../db/ops';
import { useKv } from '../../db/kv';
import { defaultGear, migrateGear, type GearState } from '../../data/gear';
import { Segmented, Switch } from '../../components/Controls';
import type { Pick } from '../../domain/contexts';
import { ART } from '../../data/tutorials';
import { TutorialView } from './Tutorial';

const PASTRIES = ['Croissant', 'Cookie', 'Cheesecake', 'Gâteau', 'Donut'];

export function PrepareSheet() {
  const req = prepareOpen.value;
  const open = req !== null;
  const date = new Date(now.value);
  const { ctx } = useMemo(() => resolveContext(date, settings.value, weather.value), [Math.floor(now.value / 60000), settings.value, weather.value]);
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const places = groupPlaces((useLive(() => db.entries.where('where').equals('out').toArray()) ?? []).filter((e) => !e.guest));
  // Les suggestions restent des suggestions : sans choix explicite, on part de la dernière boisson faite dans ce mode.
  const recent = useLive(() => db.entries.orderBy('at').reverse().limit(40).toArray()) ?? [];
  const lastSame = recent.find((e) => e.where === (req?.where ?? 'home') && !e.guest);
  const redoEntry = req?.redo !== undefined ? recent.find((e) => e.id === req.redo) : undefined;
  const lastPick: Pick | undefined = lastSame ? { name: lastSame.drink, reason: '', iced: !!lastSame.iced, color: ({ latte: 'lat', espresso: 'esp', filtre: 'fil', autre: 'lil' } as const)[lastSame.cat], cat: lastSame.cat } : undefined;
  const pick: Pick = req?.custom ?? (req?.pick === undefined ? lastPick ?? { name: 'Ma boisson', reason: '', iced: false, color: 'lat', cat: 'latte' } : ctx.picks[Math.min(req.pick, ctx.picks.length - 1)]);
  const [rawGear] = useKv<GearState>('gear', defaultGear());
  const gearNow = migrateGear(rawGear);
  const espGrind = gearNow.grind.esp;
  const basketNow = gearNow.baskets[gearNow.basket];
  const [st, setSt] = useState<PrepareState>(() => initialPrepare(pick, settings.value.defaultMilk, espGrind, basketNow));
  const [saved, setSaved] = useState(false);
  const [added, setAdded] = useState(0);
  const [resumed, setResumed] = useState(false);
  const dirty = useRef(false);
  const [favs] = useKv<FavPlace[]>('favplaces', []);
  const [fields, setFields] = useKv<string[]>('fields', []);
  const [newField, setNewField] = useState('');
  const [guide, setGuide] = useState(false);
  const expert = settings.value.level === 'expert';

  useEffect(() => { if (open) { const base = initialPrepare(pick, settings.value.defaultMilk, espGrind, basketNow); setSt({ ...base, ...(redoEntry ? { dose: redoEntry.doseG ?? base.dose, yieldG: redoEntry.yieldG ?? base.yieldG, grind: redoEntry.grind ?? base.grind, milk: redoEntry.milkType ?? base.milk, beanId: redoEntry.beanId ?? base.beanId, syrupOn: redoEntry.syrupId ? true : base.syrupOn } : {}), where: req?.where ?? 'home', place: req?.preset?.place?.slice(0, 80) ?? '', price: req?.preset?.price?.slice(0, 10) ?? '', pastry: req?.preset?.pastry?.slice(0, 40) ?? null }); setSaved(false); setAdded(0); dirty.current = false;
    const d = readDraft(localStorage.getItem('mogeum-draft'), Date.now());
    // Un brouillon n'est repris que pour le même mode (Maison / Dehors) : « Noter vite » ne tombe jamais sur un brouillon de Maison.
    if (d && req?.pick === undefined && (!req?.custom || (req.resume && d.pick.cat === req.custom.cat)) && !req?.preset?.place && !req?.preset?.price && (req?.where === undefined || req.where === d.where)) { setSt(d); setResumed(true); } else setResumed(false);
  } }, [open, req?.pick, req?.custom, req?.redo, req?.where, basketNow?.[0], basketNow?.[1], espGrind]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => { if (open && !saved && dirty.current) { try { localStorage.setItem('mogeum-draft', JSON.stringify({ at: Date.now(), st })); } catch { /* plein */ } } }, [st, open]);
  const clearDraft = () => { try { localStorage.removeItem('mogeum-draft'); } catch { /* rien */ } };
  const close = () => { prepareOpen.value = null; };
  const set = (p: Partial<PrepareState>) => { dirty.current = true; setSt((s) => ({ ...s, ...p })); };
  const isLatte = st.pick.cat === 'latte';
  const syrup = findSyrup(syrups, st.pick.syrup);
  const bean = beans.find((b) => b.id === st.beanId && !b.archived && b.family === 'cafe') ?? defaultBean(beans, st.dose);
  const liveBeans = beans.filter((b) => b.family === 'cafe' && !b.archived && b.remainingG > 0);
  const saving = useRef(false);
  const mi = milkInfo(st.milk);

  async function save() {
    if (saving.current) return; saving.current = true;
    const entry = buildEntry({ ...st, pick: { ...st.pick, name: st.pick.name.trim() || pick.name } }, bean, syrup, Date.now());
    if (entry.where === 'home' && (entry.cat === 'espresso' || entry.cat === 'latte')) entry.basket = gearNow.basket;
    await saveEntry(db, entry);
    clearDraft();
    setSaved(true);
    const delay = document.documentElement.classList.contains('rm') ? 600 : 1500;
    setTimeout(() => { close(); setSaved(false); saving.current = false; }, delay);
  }

  async function saveAndNext() {
    if (saving.current) return; saving.current = true;
    const vid = st.visitId ?? String(Date.now());
    await saveEntry(db, buildEntry({ ...st, pick: { ...st.pick, name: st.pick.name.trim() || pick.name }, visitId: vid }, bean, syrup, Date.now()));
    saving.current = false;
    setSt(nextInVisit(st, vid)); setAdded((n) => n + 1);
  }

  const stepper = (k: 'dose' | 'yieldG' | 'grind', label: string, step: number, min: number, max: number, fmt: (v: number) => string) => (
    <div class="stepper">
      <div class="muted tiny">{label}</div><div class="hd step-v">{fmt(st[k])}</div>
      <div class="step-btns">
        <button aria-label={`Diminuer ${label}`} onClick={() => set({ [k]: Math.max(min, +(st[k] - step).toFixed(1)) } as Partial<PrepareState>)}>−</button>
        <button aria-label={`Augmenter ${label}`} onClick={() => set({ [k]: Math.min(max, +(st[k] + step).toFixed(1)) } as Partial<PrepareState>)}>+</button>
      </div>
    </div>
  );

  return (
    <>
      <button class={`scrim ${open ? 'on' : ''}`} aria-label="Fermer" tabIndex={open ? 0 : -1} onClick={close} />
      <div class={`sheet glass strong ${open ? 'open' : ''}`} role="dialog" aria-modal="true" aria-label="Préparer" aria-hidden={!open}>
        <div class="grab" />
        <div class="sheet-head">
          <div><div class="muted small">Préparer · Bambino Plus</div><div class="hd sheet-title">{st.pick.name}</div></div>
          <Segmented small value={settings.value.level} onChange={(v) => updateSettings({ level: v as 'guide' | 'expert' })} options={[['guide', 'Guidé'], ['expert', 'Expert']]} />
        </div>
        <p class="muted small" style="margin:6px 0 12px">{expert ? 'Tous les réglages sont à toi.' : 'Je te guide : valeurs conseillées pour ce café.'}</p>

        {resumed && <div class="advice" style="margin-bottom:8px"><b>Brouillon repris</b><span class="muted small">Tu avais commencé cette préparation sans l’enregistrer.</span><button class="btn btn-secondary small-btn" onClick={() => { clearDraft(); setResumed(false); setSt({ ...initialPrepare(pick, settings.value.defaultMilk, espGrind, basketNow), where: req?.where ?? 'home' }); }}>Repartir de zéro</button></div>}
        <label class="edit-field" style="margin-bottom:8px"><span class="muted tiny">Nom de la boisson (modifiable)</span>
          <input type="text" aria-label="Nom de la boisson" maxLength={40} value={st.pick.name} onInput={(e) => set({ pick: { ...st.pick, name: (e.target as HTMLInputElement).value } })} /></label>
        <div class="hscroll scr chips" role="group" aria-label="Type de boisson" style="margin-bottom:8px">
          {([['espresso', 'Espresso', 'esp'], ['latte', 'Latte, cappuccino…', 'lat'], ['filtre', 'Filtre', 'fil'], ['autre', 'Autre', 'lil']] as const).map(([cat, label, color]) => (
            <button class="chip" aria-pressed={st.pick.cat === cat} onClick={() => set({ pick: { ...st.pick, cat, color }, ...(cat === 'filtre' ? { dose: gearNow.doses.v60 ?? 15 } : cat === 'espresso' || cat === 'latte' ? { dose: basketNow?.[0] ?? 18, yieldG: basketNow?.[1] ?? 36 } : {}) })}>{label}</button>
          ))}
        </div>
        <Segmented value={st.where} onChange={(v) => set({ where: v as 'home' | 'out' })} options={[['home', 'Maison'], ['out', 'Extérieur']]} />
        {st.where === 'out' && (
          <div class="out-row">
            <input aria-label="Adresse" list="known-places" placeholder="Adresse (ex. Café Yeonhui)" value={st.place} onInput={(e) => set({ place: (e.target as HTMLInputElement).value })} />
            <input aria-label="Prix" inputMode="decimal" placeholder="Prix €" value={st.price} onInput={(e) => set({ price: (e.target as HTMLInputElement).value })} />
            <datalist id="known-places">{placeSuggestions(favs, places.map((p) => p.name)).map((n) => <option value={n} />)}</datalist>
          </div>
        )}
        <div style="height:8px" />
        <Segmented value={st.iced ? 'ice' : 'hot'} onChange={(v) => set({ iced: v === 'ice' })} options={[['ice', 'Glacé'], ['hot', 'Chaud']]} />

        {isLatte && (
          <>
            <div class="muted small label">Lait · {st.iced ? 'froid, sans vapeur' : st.auto ? 'vapeur automatique' : 'vapeur à la main'}</div>
            <div class="hscroll scr chips">
              {[...MILKS.map((m) => m.name), NO_MILK].map((m) => <button class="chip" aria-pressed={st.milk === m} onClick={() => set({ milk: m })}>{m}</button>)}
            </div>
            {st.milk !== NO_MILK && mi && !st.iced && <p class="muted small" style="margin:0 0 8px">{fmtTemp(mi.tempC, settings.value.tempUnit)} · texture {mi.texture} · niveau {mi.level} — {mi.note}</p>}
            {st.milk !== NO_MILK && (<>
              <div class="muted small label">Motif de latte art (optionnel)</div>
              <div class="hscroll scr chips">
                {['Aucun', ...ART.map((a) => a.name)].map((n) => <button class="chip" aria-pressed={(ART.find((a) => a.id === st.art)?.name ?? 'Aucun') === n} onClick={() => set({ art: ART.find((a) => a.name === n)?.id })}>{n}</button>)}
              </div>
              {st.art && <button class="btn btn-secondary small-btn" onClick={() => setGuide(true)}>Guide animé du motif</button>}
            </>)}
            {!st.iced && st.milk !== NO_MILK && <Segmented value={st.auto ? 'auto' : 'manuel'} onChange={(v) => set({ auto: v === 'auto' })} options={[['auto', 'Auto'], ['manuel', 'Manuel']]} />}
          </>
        )}

        {expert && st.pick.cat !== 'autre' && st.where === 'home' && (
          <>
            <div class="steppers">
              {stepper('dose', 'Dose', 0.5, 14, 22, (v) => `${v.toString().replace('.', ',')} g`)}
              {stepper('yieldG', 'Sortie', 1, 20, 60, (v) => `${v} g`)}
              {stepper('grind', 'Mouture', 1, 1, 30, (v) => String(v))}
            </div>
            <div class="muted small ratio">Ratio <b>1 : {ratioOf(st.dose, st.yieldG).toString().replace('.', ',')}</b> · Temps cible <b>25 – 30 s</b></div>
          </>
        )}

        {syrup && st.where === 'home' && (
          <div class="syrup-row">
            <span class="syrup-dot" style={`background:${syrup.color}`} />
            <span class="grow"><b>{st.syrupOn ? `Sirop ${syrup.name.toLowerCase()} · ${syrup.doseMl} ml` : 'Sans sirop'}</b><span class="muted small">{st.syrupOn ? 'Touche pour le retirer' : 'Touche pour le remettre'}</span></span>
            <Switch checked={st.syrupOn} onChange={(v) => set({ syrupOn: v })} label="Sirop" />
          </div>
        )}

        {Object.values(identities.value).some((i) => i.kind === 'drink') && (<>
          <div class="muted small label">Mes boissons</div>
          <div class="hscroll scr chips">{Object.values(identities.value).filter((i) => i.kind === 'drink').map((i) => <button class="chip" aria-pressed={st.pick.name === i.name} onClick={() => set({ pick: { name: i.name, reason: 'Ma boisson', iced: false, color: ['lat', 'esp', 'fil', 'ice', 'lil'].includes(i.color) ? (i.color as Pick['color']) : 'lat', cat: i.cat } })}>{i.name}</button>)}</div>
        </>)}
        {st.where === 'home' && st.pick.cat !== 'autre' && liveBeans.length > 1 && (<>
          <div class="muted small label">Sachet</div>
          <div class="hscroll scr chips" role="group" aria-label="Sachet">{liveBeans.map((b) => <button class="chip" aria-pressed={bean?.id === b.id} onClick={() => set({ beanId: b.id })}>{b.name}</button>)}</div>
        </>)}
        <div class="muted small label">Avec une pâtisserie</div>
        <div class="hscroll scr chips">
          {['Aucune', ...PASTRIES, ...Object.values(identities.value).filter((i) => i.kind === 'pastry').map((i) => i.name)].map((p) => <button class="chip" aria-pressed={(st.pastry ?? 'Aucune') === p} onClick={() => set({ pastry: p === 'Aucune' ? null : p })}>{p}</button>)}
        </div>
        {st.pastry && (
          <div class="out-row">
            <input aria-label="Prix de la pâtisserie" inputMode="decimal" placeholder={`Prix ${st.pastry.toLowerCase()} €`} value={st.pastryPrice} onInput={(e) => set({ pastryPrice: (e.target as HTMLInputElement).value })} />
            <input aria-label="Autre pâtisserie" placeholder="Autre pâtisserie" onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); if (v) set({ pastry: v }); }} />
          </div>
        )}

        <div class="muted small label">Mes champs</div>
        <div class="my-fields">
          {fields.map((k) => <label class="edit-field"><span class="muted tiny">{k}</span><input type="text" value={st.extra?.[k] ?? ''} onInput={(e) => set({ extra: { ...st.extra, [k]: (e.target as HTMLInputElement).value } })} /></label>)}
          <div class="out-row"><input aria-label="Nouveau champ" placeholder="Nouveau champ (ex. Ambiance)" value={newField} onInput={(e) => setNewField((e.target as HTMLInputElement).value)} /><button class="btn btn-secondary small-btn" onClick={() => { const n = newField.trim(); if (n && !fields.includes(n)) setFields([...fields, n]); setNewField(''); }}>Ajouter</button></div>
        </div>

        <div class="sheet-actions">
          <button class="btn btn-secondary" onClick={close}>Annuler</button>
          {st.where === 'home' && (st.pick.cat === 'espresso' || st.pick.cat === 'latte') ? <button class="btn btn-secondary" onClick={() => { extraction.value = st; close(); }}>Chrono</button> : null}
          {st.where === 'out' && st.place.trim() && <button class="btn btn-secondary" onClick={saveAndNext}>+ Autre élément</button>}
          <button class="btn btn-primary grow" onClick={save}>{added ? `Enregistrer (visite : ${added + 1})` : 'Enregistrer'}</button>
        </div>

        {guide && ART.find((a) => a.id === st.art) && <TutorialView t={ART.find((a) => a.id === st.art)!} onClose={() => setGuide(false)} />}
        <div class={`done glass strong ${saved ? 'on' : ''}`} aria-live="polite">
          <svg width="70" height="70" viewBox="0 0 64 64" fill="none" stroke="var(--fil)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><circle class="ring-draw check-ring" cx="32" cy="32" r="27" stroke-dasharray="170" style="--c:170" /><path d="M20 33l9 9 16-18" /></svg>
          <div class="hd" style="font-size:26px">Enregistré</div>
          <div class="muted small">Carnet, stock et semaine mis à jour</div>
        </div>
      </div>
    </>
  );
}
