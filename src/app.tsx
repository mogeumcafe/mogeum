import { useEffect, useState } from 'preact/hooks';
import { LogoBar } from './components/Logo';
import { TabBar, type Tab } from './components/TabBar';
import { Today } from './features/today/Today';
import { Journal } from './features/journal/Journal';
import { Trends } from './features/trends/Trends';
import { PrepareSheet } from './features/prepare/PrepareSheet';
import { SettingsSheet } from './features/settings/SettingsSheet';
import { LemurFace } from './components/Lemur';
import { seeding } from './state';

const TABS: Tab[] = ['today', 'journal', 'trends', 'places'];
const readTab = (): Tab => { const h = location.hash.replace('#', '') as Tab; return TABS.includes(h) ? h : 'today'; };

function Places() {
  return (
    <div class="screen scr">
      <div class="page-head"><div><div class="muted small">Bientôt</div><h1>Adresses</h1></div></div>
      <div class="card pad" style="text-align:center"><LemurFace mood="ok" size={70} /><p class="muted">La carte arrive dans un prochain lot. Elle sera chargée à la demande.</p></div>
    </div>
  );
}

export function App() {
  const [tab, setTab] = useState<Tab>(readTab());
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
      </main>
      <TabBar tab={tab} />
      <PrepareSheet />
      <SettingsSheet />
    </div>
  );
}
