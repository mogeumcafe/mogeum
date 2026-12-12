import { db, prepareOpen, useLive } from '../../state';
import { useKv } from '../../db/kv';
import { groupPlaces } from '../../domain/places';
import type { FavPlace } from '../../domain/favplaces';
import type { WishItem } from '../../domain/importer';
import { LemurFace } from '../../components/Lemur';
import { LongTimers } from './LongTimers';
import { BackupReminder } from './BackupReminder';
import { Hero, ModeBar } from './home';

/** Dehors : noter vite, aperçu des adresses, dernières découvertes, wishlist. Aucun bloc de préparation ni de stock. */
export function HomeDehors() {
  const total = useLive(() => db.entries.count()) ?? 0;
  const outEntries = (useLive(() => db.entries.where('where').equals('out').reverse().sortBy('at')) ?? []).filter((e) => !e.guest);
  const places = groupPlaces(outEntries);
  const [favs] = useKv<FavPlace[]>('favplaces', []);
  const [wish] = useKv<WishItem[]>('wishlist', []);
  const note = (place?: string) => { prepareOpen.value = { where: 'out', preset: place ? { place } : undefined }; };
  return (
    <div class="screen scr today out">
      <Hero empty={total === 0} />
      <ModeBar />
      <section class="prep-zone rise" style="animation-delay:.4s">
        <button class="btn btn-primary btn-lg cta" style="width:100%" onClick={() => note()}>Noter vite</button>
        <p class="muted small" style="margin:8px 4px 0">Lieu, boisson, prix, pâtisserie : en quelques touches.</p>
      </section>
      <section class="block">
        <div class="block-head"><h2>Autour de toi</h2><a class="muted bold" href="#places">Adresses ›</a></div>
        <a class="card pad map-peek" href="#places" aria-label="Ouvrir les adresses">
          <span class="hd">{places.length + favs.length > 0 ? `${new Set([...places.map((p) => p.name), ...favs.map((f) => f.name)]).size} adresses` : 'Aucune adresse pour l’instant'}</span>
          <span class="muted small">{places[0] ? `Dernière visite : ${places[0].name}` : 'Place un café, un torréfacteur ou une boutique sur la carte.'}</span>
        </a>
        {favs.length > 0 && <div class="hscroll scr chips" style="margin-top:8px">{favs.map((x) => <button class="chip" onClick={() => note(x.name)}>{x.name}</button>)}</div>}
      </section>
      <section class="block">
        <div class="block-head"><h2>Dernières découvertes</h2></div>
        {outEntries.length === 0 && <div class="watch-empty"><LemurFace mood="ok" /> Rien noté dehors pour l’instant.</div>}
        {outEntries.slice(0, 5).map((e) => (
          <div class="watch-row"><LemurFace mood="happy" /><span class="grow"><b>{e.drink}</b><span class="small muted">{e.place ?? 'Dehors'}{e.price != null ? ` · ${e.price.toFixed(2).replace('.', ',')} €` : ''}{e.pastry ? ` · + ${e.pastry.toLowerCase()}` : ''}</span></span></div>
        ))}
      </section>
      <section class="block">
        <div class="block-head"><h2>Grains à essayer</h2><a class="muted bold" href="#stock">Scanner un paquet ›</a></div>
        {wish.length === 0 ? <div class="watch-empty"><LemurFace mood="ok" /> Ta liste est vide : scanne un paquet chez un torréfacteur pour la remplir.</div>
          : wish.slice(0, 4).map((w) => <div class="watch-row"><LemurFace mood="happy" /><span class="grow"><b>{w.name}</b><span class="small muted">{w.weightG} g · {w.price.toFixed(2).replace('.', ',')} €</span></span></div>)}
      </section>
      <LongTimers />
      <BackupReminder />
    </div>
  );
}
