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
import { Stock } from './features/stock/Stock';
import { Extraction } from './features/extract/Extraction';
import { seeding } from './state';

type Route = Tab | 'gear' | 'stock' | 'tea' | 'fetes' | 'studio';
const ROUTES: Route[] = ['today', 'journal', 'trends', 'places', 'gear', 'stock', 'tea', 'fetes', 'studio'];
const readTab = (): Route => { const h = location.hash.replace('#', '') as Route; return ROUTES.includes(h) ? h : 'today'; };
const barTab = (r: Route): Tab => (r === 'gear' || r === 'stock' || r === 'tea' || r === 'fetes' || r === 'studio' ? 'today' : r);

/** Charge un écran à la demande (studio, carte…) : il reste hors du cœur hors ligne initial. */
function Lazy({ load }: { load: () => Promise<{ default: ComponentType }> }) {
  const [C, setC] = useState<ComponentType | null>(null);
  useEffect(() => { load().then((m) => setC(() => m.default)); }, []);
  return C ? <C /> : <div class="screen scr"><div class="card pad skeleton" aria-busy="true">Chargement…</div></div>;
}

function Places() {
  return (
    <div class="screen scr">
      <div class="page-head"><div><div class="muted small">Bientôt</div><h1>Adresses</h1></div></div>
      <div class="card pad" style="text-align:center"><LemurFace mood="ok" size={70} /><p class="muted">La carte arrive dans un prochain lot. Elle sera chargée à la demande.</p></div>
    </div>
  );
}

export function App() {
  const [tab, setTab] = useState<Route>(readTab());
  useEffect(() => {
    const on = () => { setTab(readTab()); document.querySelector('.screen')?.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on);
  }, []);
  if (seeding.value) return <div class="splash"><LemurFace mood="happy" size={96} /><div class="hd" style="font-size:26px">Lemur-nim prépare ton carnet…</div></div>;
  return (
    <div class="phone">
      <LogoBar />
      <main key={tab} class="view">
        {tab === 'today' && <Today />}
        {tab === 'journal' && <Journal />}
        {tab === 'trends' && <Trends />}
        {tab === 'places' && <Places />}
        {tab === 'gear' && <Gear />}
        {tab === 'stock' && <Stock />}
        {tab === 'tea' && <Tea />}
        {tab === 'fetes' && <Fetes />}
        {tab === 'studio' && <Lazy load={() => import('./features/studio/Studio')} />}
      </main>
      <TabBar tab={barTab(tab)} />
      <PrepareSheet />
      <SettingsSheet />
      <Extraction />
    </div>
  );
}
