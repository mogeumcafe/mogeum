import { homeMode, openAssistant, prepareOpen } from '../state';

export type Tab = 'today' | 'recettes' | 'journal' | 'trends' | 'places';
const TABS: { id: Tab; label: string; d: string }[] = [
  { id: 'today', label: 'Aujourd’hui', d: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z' },
  { id: 'recettes', label: 'Recettes', d: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM9 9h5M9 13h5' },
  { id: 'journal', label: 'Carnet', d: 'M6 4h11a1 1 0 0 1 1 1v15H7a1 1 0 0 1-1-1zM9 8h6M9 12h6' },
  { id: 'trends', label: 'Tendances', d: 'M4 19V5M4 19h16M8 15l4-4 3 3 5-6' },
  { id: 'places', label: 'Adresses', d: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21zM12 7.5a2 2 0 1 0 0 4a2 2 0 0 0 0-4' }
];

/** Barre flottante en verre : l'onglet actif s'étire pour afficher son libellé ; Préparer reste un bouton distinct. */
/** Les onglets suivent le mode : Maison = Recettes, Dehors = Adresses. Le bouton carré lance l'Assistant (Maison) ou Noter (Dehors). */
const ORDER: Record<'home' | 'out', Tab[]> = { home: ['today', 'recettes', 'journal', 'trends'], out: ['today', 'places', 'journal', 'trends'] };

export function TabBar({ tab }: { tab: Tab }) {
  const out = homeMode.value === 'out';
  const tabs = ORDER[out ? 'out' : 'home'].map((id) => TABS.find((x) => x.id === id)!);
  return (
    <nav class="tabbar" aria-label="Navigation">
      <div class="glass tabs">
        {tabs.map((t) => (
          <a class={`tabb ${tab === t.id ? 'on' : ''}`} href={`#${t.id}`} aria-label={t.label} aria-current={tab === t.id ? 'page' : undefined} style={`flex:${tab === t.id ? 2.4 : 1}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={t.d} /></svg>
            <span>{t.label}</span>
          </a>
        ))}
      </div>
      <button class="btn-prepare" aria-label={out ? 'Noter' : 'Assistant'} onClick={() => (out ? (prepareOpen.value = { where: 'out' }) : openAssistant())}>
        {out
          ? <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          : <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 9h12v4a6 6 0 0 1-6 6h0a6 6 0 0 1-6-6z" /><path d="M17 10h1.5a2.5 2.5 0 0 1 0 5H16.5M9 3c0 1.5 1.5 1.5 1.5 3M13 3c0 1.5 1.5 1.5 1.5 3" /></svg>}
      </button>
    </nav>
  );
}
