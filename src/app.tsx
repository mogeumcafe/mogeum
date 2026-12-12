import { useEffect, useState } from 'preact/hooks';
import type { ComponentType } from 'preact';
import { LogoBar } from './components/Logo';
import { TabBar, type Tab } from './components/TabBar';
import { Today } from './features/today/Today';
import { Journal } from './features/journal/Journal';
import { Trends } from './features/trends/Trends';
import { PrepareSheet } from './features/prepare/PrepareSheet';
import { SettingsSheet } from './features/settings/SettingsSheet';
import { LemurFace } from './components/Lemur';
import { Gear } from './features/gear/Gear';
import { Tea } from './features/tea/Tea';
import { Fetes } from './features/holidays/Fetes';
import { Places } from './features/places/Places';
import { Custom } from './features/custom/Custom';
import { Stock } from './features/stock/Stock';
import { StatusPill } from './components/StatusPill';
import { Wardrobe } from './features/lemur/Wardrobe';
import { Extraction } from './features/extract/Extraction';
import { seeding, prepareOpen, setHomeMode, openAssistant, buyPreset, booted, db } from './state';
import { parseDeepLink } from './domain/deeplink';
import { addFav, type FavPlace } from './domain/favplaces';
import type { Coord } from './domain/map';
import { getKv, setKv } from './db/kv';
import { startTimer, type LongTimer } from './domain/longtimer';
import { Shortcuts } from './features/shortcuts/Shortcuts';
import { Import } from './features/import/Import';
import { Wrapped } from './features/wrapped/Wrapped';
import { Recipes } from './features/journal/Recipes';
import { AssistantSheet } from './features/assistant/AssistantSheet';

type Route = Tab | 'gear' | 'stock' | 'tea' | 'fetes' | 'studio' | 'custom' | 'wardrobe' | 'shortcuts' | 'import' | 'wrapped';
const ROUTES: Route[] = ['today', 'recettes', 'journal', 'trends', 'places', 'gear', 'stock', 'tea', 'fetes', 'studio', 'custom', 'wardrobe', 'shortcuts', 'import', 'wrapped'];
const readTab = (): Route => { const h = location.hash.replace('#', '') as Route; return ROUTES.includes(h as Route) ? (h as Route) : 'today'; };
const barTab = (r: Route): Tab => (r === 'gear' || r === 'stock' || r === 'tea' || r === 'fetes' || r === 'studio' || r === 'custom' || r === 'wardrobe' || r === 'shortcuts' || r === 'import' || r === 'wrapped' ? 'today' : r);

/** Charge un écran à la demande (studio, carte…) : il reste hors du cœur hors ligne initial. */
function Lazy({ load }: { load: () => Promise<{ default: ComponentType }> }) {
  const [C, setC] = useState<ComponentType | null>(null);
  useEffect(() => { load().then((m) => setC(() => m.default)); }, []);
  return C ? <C /> : <div class="screen scr"><div class="card pad skeleton" aria-busy="true">Chargement…</div></div>;
}

/** Liens directs pour l'app Raccourcis (voir domain/deeplink.ts). Retourne la route à afficher, ou null si ce n'est pas un lien direct. */
function applyDeepLink(): string | null {
  const d = parseDeepLink(location.hash);
  if (!d) return null;
  let to = '#today';
  if (d.kind === 'noter') { setHomeMode('out'); prepareOpen.value = { where: 'out', preset: { place: d.place, price: d.price, pastry: d.pastry } }; }
  else if (d.kind === 'preparer') { setHomeMode('home'); openAssistant(); }
  else if (d.kind === 'sachet') { buyPreset.value = { name: d.name, price: d.price, weight: d.weight }; to = '#stock'; }
  else if (d.kind === 'entretien') to = '#gear';
  else if (d.kind === 'adresse') {
    setHomeMode('out');
    void booted.then(() => db.transaction('rw', db.kv, async () => {
      await setKv('favplaces', addFav(await getKv<FavPlace[]>('favplaces', []), d.name, d.city));
      if (d.coord) await setKv('placecoords', { ...(await getKv<Record<string, Coord>>('placecoords', {})), [d.name]: d.coord });
    }));
    to = '#places';
  }
  else if (d.kind === 'minuteur') {
    void booted.then(() => db.transaction('rw', db.kv, async () => {
      const l = await getKv<LongTimer[]>('timers', []); const n = Date.now();
      if (l.some((x) => x.name === d.name && n - x.startAt < 60_000)) return; // même lien ouvert deux fois
      await setKv('timers', [...l, startTimer(d.name, d.hours, n)]);
    }));
  }
  history.replaceState(null, '', location.pathname + location.search + to);
  return to;
}

export function App() {
  const [tab, setTab] = useState<Route>(() => { applyDeepLink(); return readTab(); });
  useEffect(() => {
    const on = () => { applyDeepLink(); setTab(readTab()); document.querySelector('.screen')?.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  if (seeding.value) return <div class="splash"><LemurFace mood="happy" size={96} /><div class="hd" style="font-size:26px">Lemur-nim prépare ton carnet…</div></div>;
  return (
    <div class="phone">
      <LogoBar />
      <StatusPill />
      <main key={tab} class="view">
        {tab === 'today' && <Today />}
        {tab === 'recettes' && <div class="screen scr"><div class="page-head"><div><div class="muted small">Recettes · Maison</div><h1>Comment on fait ?</h1></div></div><Recipes /></div>}
        {tab === 'journal' && <Journal />}
        {tab === 'trends' && <Trends />}
        {tab === 'places' && <Places />}
        {tab === 'gear' && <Gear />}
        {tab === 'stock' && <Stock />}
        {tab === 'tea' && <Tea />}
        {tab === 'fetes' && <Fetes />}
        {tab === 'custom' && <Custom />}
        {tab === 'wardrobe' && <Wardrobe />}
        {tab === 'shortcuts' && <Shortcuts />}
        {tab === 'import' && <Import />}
        {tab === 'wrapped' && <Wrapped />}
        {tab === 'studio' && <Lazy load={() => import('./features/studio/Studio')} />}
      </main>
      <TabBar tab={barTab(tab)} />
      <PrepareSheet />
      <AssistantSheet />
      <SettingsSheet />
      <Extraction />
    </div>
  );
}
