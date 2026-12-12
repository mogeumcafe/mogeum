import { useState } from 'preact/hooks';
import { db } from '../../state';
import { useKv } from '../../db/kv';
import { fmtEur } from '../../domain/stock';
import type { Bean } from '../../domain/types';

export interface WishItem { id: string; name: string; price: number; weightG: number }
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : undefined; };

/** Devant le paquet en boutique : prix au kg et par dose, comparés à mes sachets. Saisie à la main (l'OCR n'est pas adopté). */
export function BuyCheck({ beans }: { beans: Bean[] }) {
  const [wish, setWish] = useKv<WishItem[]>('wishlist', []);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(''); const [price, setPrice] = useState(''); const [weight, setWeight] = useState('');
  const p = num(price), w = num(weight);
  const perKg = p && w ? p / (w / 1000) : undefined;
  const perDose = p && w ? p / (w / 18) : undefined;
  const mine = beans.filter((b) => b.family === 'cafe' && b.weightG > 0 && b.price > 0).map((b) => b.price / (b.weightG / 1000));
  const avg = mine.length ? mine.reduce((a, b) => a + b, 0) / mine.length : undefined;
  const reset = () => { setName(''); setPrice(''); setWeight(''); setOpen(false); };
  return (
    <section class="block">
      <div class="block-head"><h2>Acheter des grains ?</h2><button class="btn btn-secondary small-btn" onClick={() => setOpen(!open)}>{open ? 'Fermer' : 'Comparer un paquet'}</button></div>
      {open && (
        <div class="card pad my-editor">
          <input class="my-input" aria-label="Nom du paquet" placeholder="Nom du café" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
          <div class="edit-grid">
            <label class="edit-field"><span class="muted tiny">Prix</span><input type="text" inputMode="decimal" aria-label="Prix du paquet" value={price} onInput={(e) => setPrice((e.target as HTMLInputElement).value)} /></label>
            <label class="edit-field"><span class="muted tiny">Poids (g)</span><input type="text" inputMode="numeric" aria-label="Poids du paquet" value={weight} onInput={(e) => setWeight((e.target as HTMLInputElement).value)} /></label>
          </div>
          {perKg !== undefined && <div class="advice"><b>{fmtEur(perKg)} / kg · {fmtEur(perDose)} la dose de 18 g</b><span class="muted small">{avg !== undefined ? `Tes sachets : ${fmtEur(avg)} / kg en moyenne.` : 'Pas encore de sachet avec prix pour comparer.'} Matière première seulement.</span></div>}
          <div class="detail-actions">
            <button class="btn btn-secondary small-btn" disabled={!name.trim() || !p || !w} onClick={() => { setWish([...wish, { id: String(Date.now()), name: name.trim(), price: p!, weightG: w! }]); reset(); }}>Wishlist</button>
            <button class="btn btn-primary small-btn" disabled={!name.trim() || !p || !w} onClick={async () => { await db.beans.add({ family: 'cafe', name: name.trim(), origin: '', roaster: '', price: p!, weightG: w!, remainingG: w!, doseG: 18, color: '#FF8A5C' }); reset(); }}>Ajouter au stock</button>
          </div>
        </div>
      )}
      {wish.length > 0 && <div class="card list">{wish.map((x) => (
        <div class="entry"><div class="entry-row"><span class="grow"><span class="hd entry-name">{x.name}</span><span class="muted small">{fmtEur(x.price)} · {x.weightG} g · {fmtEur(x.price / (x.weightG / 1000))} / kg</span></span>
          <button class="btn btn-secondary small-btn" onClick={() => setWish(wish.filter((y) => y.id !== x.id))}>Retirer</button></div></div>
      ))}</div>}
    </section>
  );
}
