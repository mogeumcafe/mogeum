import { db, prepareOpen, useLive } from '../../state';
import { useKv } from '../../db/kv';
import { groupPlaces } from '../../domain/places';
import { KIND_LABEL, favKind, type FavPlace } from '../../domain/favplaces';
import type { WishItem } from '../../domain/importer';
import { LemurFace } from '../../components/Lemur';
import { LongTimers } from './LongTimers';
import { BackupReminder } from './BackupReminder';
import { CityScene, HomeHead, ModeBar, SettingsButton } from './home';

const PIN_COLORS = ['var(--lat)', 'var(--fil)', 'var(--lil)'];
const CAT_COLOR: Record<string, string> = { latte: 'var(--lat)', espresso: 'var(--esp)', filtre: 'var(--fil)', autre: 'var(--lil)' };
const num = (n: number) => String(n).replace('.', ',');

/** Dehors : noter vite, aperçu des adresses, dernières découvertes, wishlist. Aucun bloc de préparation ni de stock. */
export function HomeDehors() {
  const outEntries = (useLive(() => db.entries.where('where').equals('out').reverse().sortBy('at')) ?? []).filter((e) => !e.guest);
  const places = groupPlaces(outEntries);
  const [favs] = useKv<FavPlace[]>('favplaces', []);
  const [wish] = useKv<WishItem[]>('wishlist', []);
  const note = (place?: string) => { prepareOpen.value = { where: 'out', preset: place ? { place } : undefined }; };
  const kindOf = (name: string) => { const f = favs.find((x) => x.name.trim().toLowerCase() === name.trim().toLowerCase()); return f ? KIND_LABEL[favKind(f)] : 'Café'; };
  const all = [...new Map([...places.map((p) => [p.name.toLowerCase(), p.name] as const), ...favs.map((f) => [f.name.toLowerCase(), f.name] as const)]).values()];
  const near = all.slice(0, 3);
  return (
    <div class="screen scr today out home-v3">
      <div class="out-band" aria-hidden="true" />
      <ModeBar />
      <SettingsButton />
      <HomeHead title="Je goûte quoi, et où ?" />
      <CityScene />
      <button class="big-cta press" onClick={() => note()}>
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        Noter vite
      </button>
      <a class="card map-peek press" href="#places" aria-label="Ouvrir les adresses">
        <span class="map-head"><span class="hd">Autour de moi</span><span class="muted small">carte schématique</span></span>
        <svg viewBox="0 0 334 118" width="100%" role="img" aria-label={near.length ? `Mini carte : ${near.length} lieu${near.length > 1 ? 'x' : ''}` : 'Mini carte vide'} class="mini-map">
          <rect x="0" y="0" width="334" height="118" fill="var(--s2)" />
          <path d="M0 92C60 84 100 104 170 96S290 80 334 90" fill="none" stroke="#9CC6F2" stroke-width="12" opacity=".75" />
          <rect x="226" y="12" width="62" height="40" rx="10" fill="#BFE5C9" opacity=".8" />
          <g stroke="var(--ln)" stroke-width="5" stroke-linecap="round" fill="none"><path d="M0 40h334M70 0v118M170 0v70M250 56v62" /></g>
          <g stroke="var(--bg)" stroke-width="1.6" fill="none" stroke-dasharray="4 5"><path d="M0 40h334M70 0v118" /></g>
          {near.map((_, i) => { const [x, y] = [[55, 34], [167, 56], [273, 52]][i]; return <g><path d={`M${x - 11} ${y}c0-8 6-12 11-12s11 4 11 12c0 7-11 17-11 17S${x - 11} ${y + 7} ${x - 11} ${y}z`} fill={PIN_COLORS[i]} stroke="var(--s)" stroke-width="2" /><circle cx={x} cy={y} r="3.6" fill="#fff" /></g>; })}
        </svg>
        {near.length === 0
          ? <span class="muted small" style="margin:8px 4px 0;display:block">Aucune adresse pour l’instant : place un café, un torréfacteur ou une boutique sur la carte.</span>
          : <span class="near-list">{near.map((n, i) => <span><b style={`color:${['var(--lat-t)', 'var(--fil-t)', 'var(--tx)'][i]}`}>{kindOf(n)}</b> {n}</span>)}</span>}
      </a>
      {favs.length > 0 && <div class="hscroll scr chips fav-places">{favs.map((x) => <button class="chip" onClick={() => note(x.name)}>{x.name}</button>)}</div>}
      <section class="block3">
        <div class="blabel" style="margin:0 0 6px 2px">Dernières découvertes</div>
        {outEntries.length === 0 && <div class="card watch-card"><LemurFace mood="ok" size={36} /><span class="grow muted">Rien noté dehors pour l’instant.</span></div>}
        {outEntries.length > 0 && (
          <div class="card finds">
            {outEntries.slice(0, 4).map((e) => (
              <div class="find">
                <span class="find-dot" style={`background:${CAT_COLOR[e.cat] ?? 'var(--lil)'}`} />
                <div class="grow"><div class="find-place">{e.place ?? 'Dehors'}</div><div class="muted small">{e.drink}{e.price != null ? ` · ${e.price.toFixed(2).replace('.', ',')} €` : ''}{e.pastry ? ` · + ${e.pastry.toLowerCase()}` : ''}</div></div>
                {e.rating ? <div class="find-note"><svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="var(--lat)" stroke="var(--lat)" stroke-width="1.8" stroke-linejoin="round"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>{num(e.rating)}</div> : null}
              </div>
            ))}
          </div>
        )}
      </section>
      <section class="block3">
        <div class="blabel" style="margin:0 0 6px 2px">Wishlist de grains</div>
        {wish.length === 0
          ? <div class="card watch-card"><LemurFace mood="ok" size={36} /><span class="grow muted">Ta liste est vide : scanne un paquet chez un torréfacteur pour la remplir.</span></div>
          : <div class="chips-wrap">{wish.slice(0, 6).map((w) => <a class="chip" href="#stock"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--ac)" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v17l-6-4-6 4z" /></svg>{w.name}</a>)}</div>}
      </section>
      <a class="scan-btn press" href="#stock">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" /></svg>
        Scanner un paquet
      </a>
      <div class="v3-pad"><LongTimers /><BackupReminder /></div>
    </div>
  );
}
