import { downloadBackup } from '../../db/backup';
import { writeMeta } from '../../domain/backupReminder';
import { loc } from '../../i18n';
import { useEffect, useRef, useState } from 'preact/hooks';
import { Peek } from '../../components/Peek';
import { db, now, settings, updateSettings, useLive, openAssistant } from '../../state';
import { beanFacts, fmtEur, restDays, shrinkPhoto, syrupFacts, type StockKind } from '../../domain/stock';
import type { Bean, Syrup } from '../../domain/types';
import { PageHead, Segmented } from '../../components/Controls';
import { StockRing } from '../../components/Ring';
import { Lemur } from '../../components/Lemur';
import { BuyCheck } from './BuyCheck';

type Item = (Bean & { kind: 'cafe' | 'the' }) | (Syrup & { kind: 'sirop' });
const TEA_DEFAULTS = { type: 'Thé', tempC: 90, timeS: 180, infusions: 3 };

function usePhotoUrl(blob?: Blob) {
  const [url, setUrl] = useState<string>();
  useEffect(() => { if (!blob) { setUrl(undefined); return; } const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  return url;
}

function Illustration({ kind, color }: { kind: StockKind; color: string }) {
  return kind === 'sirop' ? (
    <svg viewBox="0 0 60 100" width="52" height="86" aria-hidden="true"><ellipse cx="30" cy="97" rx="22" ry="3" fill="rgba(40,20,80,.25)" /><rect x="22" y="4" width="16" height="10" rx="3" fill="#1C1A24" /><path d="M23 14h14v10l9 10v54a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V34l9-10z" fill={color} /><rect x="18" y="52" width="24" height="28" rx="5" fill="rgba(255,255,255,.95)" /><rect x="22" y="60" width="16" height="3.4" rx="1.7" fill={color} /></svg>
  ) : (
    <svg viewBox="0 0 80 100" width="68" height="85" aria-hidden="true"><ellipse cx="40" cy="97" rx="30" ry="3" fill="rgba(40,20,80,.25)" /><path d="M14 8h52l4 14v68a6 6 0 0 1-6 6H16a6 6 0 0 1-6-6V22z" fill={color} /><rect x="14" y="8" width="52" height="8" rx="2" fill="rgba(255,255,255,.35)" /><rect x="21" y="40" width="38" height="32" rx="6" fill="rgba(255,255,255,.95)" /><rect x="27" y="48" width="26" height="3.4" rx="1.7" fill={color} /><rect x="27" y="56" width="18" height="3.4" rx="1.7" fill={color} /></svg>
  );
}

const heroBg = (c: string) => `linear-gradient(170deg, color-mix(in srgb, ${c} 28%, var(--s)), color-mix(in srgb, ${c} 10%, var(--s)))`;

export function Stock() {
  const [kind, setKind] = useState<StockKind>('cafe');
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const syrups = useLive(() => db.syrups.toArray()) ?? [];
  const [showOld, setShowOld] = useState(false);
  const oldCount = kind === 'sirop' ? 0 : beans.filter((b) => b.family === kind && b.archived).length;
  const items: Item[] = kind === 'sirop' ? syrups.map((s) => ({ ...s, kind: 'sirop' as const })) : beans.filter((b) => b.family === kind && !!b.archived === showOld).map((b) => ({ ...b, kind: kind as 'cafe' | 'the' }));
  const [sel, setSel] = useState<{ item: Item; rect: DOMRect } | null>(null);
  const [adding, setAdding] = useState(false);
  const title = { cafe: 'Sachets', the: 'Thés', sirop: 'Sirops' }[kind];
  const rootRef = useRef<HTMLDivElement>(null);

  const open = (item: Item, el: HTMLElement) => setSel({ item, rect: el.getBoundingClientRect() });
  const live = sel && (sel.item.kind === 'sirop' ? syrups.find((s) => s.id === sel.item.id) : beans.find((b) => b.id === sel.item.id));

  async function addItem() {
    setAdding(true);
    if (kind === 'sirop') await db.syrups.add({ name: 'Nouveau sirop', brand: '', price: 9.9, volumeMl: 700, remainingMl: 700, doseMl: 15, color: '#FFC857' });
    else await db.beans.add({ family: kind, name: kind === 'the' ? 'Nouveau thé' : 'Nouveau café', origin: '', roaster: '', price: 12, weightG: kind === 'the' ? 100 : 250, remainingG: kind === 'the' ? 100 : 250, doseG: kind === 'the' ? 4 : 18, color: kind === 'the' ? '#8E6BFF' : '#FF8A5C', ...(kind === 'the' ? TEA_DEFAULTS : {}) });
    setAdding(false);
  }

  return (
    <div class="screen scr stock" ref={rootRef}>
      <PageHead title={title} sub={`${items.length} ${kind === 'cafe' ? 'cafés' : kind === 'the' ? 'thés' : 'sirops'}`} back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="glass period-bar"><Segmented value={kind} onChange={(v) => { setKind(v as StockKind); setSel(null); }} options={[['cafe', 'Cafés'], ['the', 'Thés'], ['sirop', 'Sirops']]} /></div>
      <Peek />
      {oldCount > 0 || showOld ? <div class="hscroll scr chips"><button class="chip" aria-pressed={!showOld} onClick={() => setShowOld(false)}>En cours</button><button class="chip" aria-pressed={showOld} onClick={() => setShowOld(true)}>Archivés ({oldCount})</button></div> : null}
      <div class="stock-grid">
        {items.map((it) => <Card item={it} onOpen={(el) => open(it, el)} />)}
        {!showOld && <button class="card stock-card add-card" onClick={addItem} disabled={adding} aria-label={`Ajouter ${kind === 'sirop' ? 'un sirop' : kind === 'the' ? 'un thé' : 'un sachet'}`}><span class="add-plus">+</span><b>Ajouter</b></button>}
      </div>
      {kind === 'cafe' && <BuyCheck beans={beans} />}
      <div class="card pad export-row">
        <span class="grow"><b>Exporter toutes mes données</b><span class="muted small">Sachets en stock et archivés, sirops, carnet, recettes, adresses, réglages et photos : un seul fichier à réimporter après une mise à jour.</span></span>
        <button class="btn btn-secondary small-btn" onClick={() => downloadBackup(db).then(() => writeMeta({ lastBackupAt: Date.now(), snoozedUntil: undefined }, Date.now()))}>Exporter</button>
      </div>
      {items.length === 0 && <div class="empty-note"><Lemur size={56} costume={['gat']} /><p>Rien ici pour l’instant. Ajoute le premier !</p></div>}
      {sel && live && <Fiche item={{ ...live, kind: sel.item.kind } as Item} rect={sel.rect} root={rootRef.current} onClose={() => setSel(null)} />}
    </div>
  );
}

function Card({ item, onOpen }: { item: Item; onOpen: (el: HTMLElement) => void }) {
  const photo = usePhotoUrl(item.photo);
  const sy = item.kind === 'sirop';
  const amount = sy ? (item as Syrup).remainingMl : (item as Bean).remainingG;
  const total = sy ? (item as Syrup).volumeMl : (item as Bean).weightG;
  const dose = sy ? (item as Syrup).doseMl : (item as Bean).doseG;
  return (
    <button class="card stock-card" onClick={(e) => onOpen(e.currentTarget as HTMLElement)}>
      <span class="stock-photo" style={`background:${photo ? `center/cover url(${photo})` : heroBg(item.color)}`}>{!photo && <Illustration kind={item.kind} color={item.color} />}</span>
      <span class="stock-body"><b>{item.name}</b><span class="hd stock-amt" style={`color:${item.color}`}>{amount} {sy ? 'ml' : 'g'}</span><span class="muted small">{amount === total ? 'fermé' : !(dose > 0) ? '' : `≈ ${Math.floor(amount / dose)} ${item.kind === 'the' ? 'infusions' : item.kind === 'sirop' ? 'boissons' : 'doses'}`}</span></span>
    </button>
  );
}

function Fiche({ item, rect, root, onClose }: { item: Item; rect: DOMRect; root: HTMLElement | null; onClose: () => void }) {
  const [on, setOn] = useState(false);
  const photo = usePhotoUrl(item.photo);
  const expert = settings.value.level === 'expert';
  const base = root?.closest('.phone')?.getBoundingClientRect() ?? { left: 0, top: 0, width: innerWidth, height: innerHeight };
  const t = rect.top - base.top, l = rect.left - base.left, r = base.width - (rect.left - base.left) - rect.width, b = base.height - (rect.top - base.top) - rect.height;
  useEffect(() => { const id = requestAnimationFrame(() => requestAnimationFrame(() => setOn(true))); return () => cancelAnimationFrame(id); }, []);
  const close = () => { setOn(false); setTimeout(onClose, document.documentElement.classList.contains('rm') ? 0 : 380); };
  const sy = item.kind === 'sirop';
  const bean = item as Bean, syrup = item as Syrup;
  const f = sy ? syrupFacts(syrup) : beanFacts(bean);
  const amount = sy ? syrup.remainingMl : bean.remainingG, total = sy ? syrup.volumeMl : bean.weightG;
  const table = sy ? db.syrups : db.beans;
  const patch = (p: Record<string, unknown>) => void (table as unknown as { update: (id: number, p: object) => Promise<number> }).update(item.id!, p);
  async function onPhoto(e: Event) { const i = e.target as HTMLInputElement; const file = i.files?.[0]; i.value = ''; if (file) patch({ photo: await shrinkPhoto(file) }); }
  const lastUses = useLive(() => db.entries.orderBy('at').reverse().filter((e) => (sy ? e.syrupId : e.beanId) === item.id).limit(3).toArray(), [item.id, sy]) ?? [];
  const rest = !sy ? restDays(bean.roastedOn, now.value) : undefined;
  // Ouverture/fermeture en transform + opacité (composités par le GPU) : bien plus fluide qu'un clip-path sur toute la fiche.
  const sc = Math.max(0.2, Math.min(1, rect.width / base.width));
  const motion = on ? 'transform:none;opacity:1;border-radius:0' : `transform:translate(${l}px,${t}px) scale(${sc});opacity:0;border-radius:${Math.round(24 / sc)}px`;

  const field = (label: string, value: string | number | undefined, key: string, opts: { num?: boolean; suffix?: string } = {}) => (
    <label class={`field ${expert ? 'edit' : ''}`}><span class="muted tiny">{label}{expert && <i>modifier</i>}</span>
      <input value={value ?? ''} inputMode={opts.num ? 'decimal' : 'text'} readOnly={!expert} aria-label={label}
        onChange={(e) => { const v = (e.target as HTMLInputElement).value; patch({ [key]: opts.num ? Number(v.replace(',', '.')) || 0 : v }); }} />
    </label>
  );
  const info = (label: string, value: string) => <div class="field"><span class="muted tiny">{label}</span><b>{value}</b></div>;

  return (
    <div class={`fiche ${on ? 'on' : ''}`} style={motion} role="dialog" aria-label={item.name}>
      <div class="fiche-hero" style={`background:${photo ? `center/cover url(${photo})` : heroBg(item.color)}`}>
        {!photo && <Illustration kind={item.kind} color={item.color} />}
        <button class="glass back-btn" onClick={close} aria-label="Fermer">‹</button>
        <label class="glass photo-btn">Photo<input type="file" accept="image/*" class="sr-only" onChange={onPhoto} /></label>
      </div>
      <div class="fiche-body">
        <div class="muted small">{sy ? `${syrup.brand || 'Marque à saisir'} · ${syrup.volumeMl} ml` : `${bean.origin || 'Origine à saisir'}${bean.roaster ? ` · ${bean.roaster}` : ''}`}</div>
        <h2 class="hd fiche-title">{item.name}</h2>
        <div class="fiche-ring"><StockRing value={f.ratio} color={item.color} size={118}><span class="hd" style="font-size:20px">{Math.round(f.ratio * 100)}%</span></StockRing>
          <div><div class="hd fiche-amt" style={`color:${item.color}`}>{amount} {sy ? 'ml' : 'g'}</div><div class="muted small">restants sur {total} {sy ? 'ml' : 'g'}<br />≈ <b style="color:var(--tx)">{f.dosesLeft} {item.kind === 'the' ? 'infusions' : sy ? 'boissons' : 'doses'}</b></div></div></div>
        <div class="row-between" style="margin:6px 0 8px"><div class="lbl" style="margin:0">{expert ? 'Expert · tous les champs' : 'Essentiel'}</div>
          <Segmented small value={settings.value.level} onChange={(v) => updateSettings({ level: v as 'guide' | 'expert' })} options={[['guide', 'Guidé'], ['expert', 'Expert']]} /></div>
        <div class="fields">
          {field('Nom', item.name, 'name')}
          {sy ? (<>
            {field('Marque', syrup.brand, 'brand')}{field('Parfum', syrup.flavor, 'flavor')}{field('À consommer avant (AAAA-MM-JJ)', syrup.bestBefore, 'bestBefore')}{field('Prix (€)', syrup.price, 'price', { num: true })}
            {info('Prix par boisson', fmtEur((f as ReturnType<typeof syrupFacts>).pricePerDrink))}
            {expert && <>{field('Volume (ml)', syrup.volumeMl, 'volumeMl', { num: true })}{field('Restant (ml)', syrup.remainingMl, 'remainingMl', { num: true })}{field('Dose (ml)', syrup.doseMl, 'doseMl', { num: true })}{info('Prix aux 100 ml', fmtEur((f as ReturnType<typeof syrupFacts>).pricePer100ml))}</>}
          </>) : (<>
            {field(item.kind === 'the' ? 'Fournisseur' : 'Torréfacteur', bean.roaster, 'roaster')}{field('Prix (€)', bean.price, 'price', { num: true })}
            {item.kind === 'the' ? info('Prix par infusion', fmtEur((f as ReturnType<typeof beanFacts>).pricePerDose)) : info('Prix au kg', fmtEur((f as ReturnType<typeof beanFacts>).pricePerKg))}
            {field('Origine', bean.origin, 'origin')}
            {item.kind === 'cafe' && field('Process (lavé, natural…)', bean.process, 'process')}
            {field('Notes de dégustation', item.kind === 'the' ? bean.notes : bean.notes, 'notes')}
            {item.kind === 'the' && <>{field('Type', bean.type, 'type')}{field('Température (°C)', bean.tempC, 'tempC', { num: true })}{field('Temps (s)', bean.timeS, 'timeS', { num: true })}</>}
            {expert && <>{field('Dose de référence (g)', bean.doseG, 'doseG', { num: true })}{field('Restant (g)', bean.remainingG, 'remainingG', { num: true })}{field('Poids du paquet (g)', bean.weightG, 'weightG', { num: true })}
              {field(item.kind === 'the' ? 'Cultivar' : 'Variété', bean.variety, 'variety')}{field('Altitude', bean.altitude, 'altitude')}
              {field(item.kind === 'the' ? 'Récolte' : 'Torréfié le (AAAA-MM-JJ)', item.kind === 'the' ? bean.harvest : bean.roastedOn, item.kind === 'the' ? 'harvest' : 'roastedOn')}
              {field('Ouvert le (AAAA-MM-JJ)', bean.openedOn, 'openedOn')}{field('À consommer avant (AAAA-MM-JJ)', bean.bestBefore, 'bestBefore')}
              {item.kind === 'cafe' && rest !== undefined && info('Repos', `${rest} jours`)}
              {info('Prix aux 100 g', fmtEur((f as ReturnType<typeof beanFacts>).pricePer100g))}</>}
          </>)}
        </div>
        {lastUses.length > 0 && <div class="fields"><div class="lbl">Dernières préparations</div>{lastUses.map((e) => <div class="field"><span class="muted tiny">{new Date(e.at).toLocaleDateString(loc(), { day: 'numeric', month: 'short' })}</span><b>{e.drink}</b></div>)}</div>}
        <div class="set-actions">
          {item.kind === 'the' ? <a class="btn btn-primary grow" href="#tea" onClick={() => localStorage.setItem('mogeum-tea-id', String(item.id))}>Préparer ce thé</a> : !sy && <button class="btn btn-primary grow" onClick={() => { location.hash = '#today'; openAssistant({ beanId: item.id }); }}>Préparer avec ce café</button>}
          {!sy && <button class="btn btn-secondary small-btn" onClick={() => { patch({ archived: !bean.archived }); close(); }}>{bean.archived ? 'Sortir des archives' : 'Archiver'}</button>}
          <button class="btn btn-secondary small-btn" onClick={async () => { if (confirm(`Supprimer « ${item.name} » ?`)) { await table.delete(item.id!); close(); } }}>Supprimer</button>
        </div>
      </div>
    </div>
  );
}
