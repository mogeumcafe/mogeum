import { useEffect, useState } from 'preact/hooks';
import { db, buyPreset } from '../../state';
import { useKv } from '../../db/kv';
import { fmtEur } from '../../domain/stock';
import type { Bean } from '../../domain/types';
import { parsePack } from '../../domain/ocr';

export interface WishItem { id: string; name: string; price: number; weightG: number }
const num = (v: string) => { const n = parseFloat(v.replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : undefined; };

/** Devant le paquet en boutique : photo lue en local (OCR chargé au premier scan) ou saisie à la main ; prix au kg et par dose comparés à mes sachets. */
export function BuyCheck({ beans }: { beans: Bean[] }) {
  const [wish, setWish] = useKv<WishItem[]>('wishlist', []);
  const pre = buyPreset.value;
  const [open, setOpen] = useState(!!pre);
  const [name, setName] = useState(pre?.name ?? ''); const [price, setPrice] = useState(pre?.price ?? ''); const [weight, setWeight] = useState(pre?.weight ?? '');
  useEffect(() => { if (buyPreset.value) buyPreset.value = null; }, []);
  const [scan, setScan] = useState<'' | 'load' | 'fail' | 'done'>('');
  async function scanPhoto(file: File) {
    setScan('load');
    try {
      const { createWorker } = await import('tesseract.js');
      const dir = `${import.meta.env.BASE_URL}ocr`;
      const worker = await createWorker('fra', 1, { workerPath: `${dir}/worker.min.js`, corePath: dir, langPath: dir, gzip: true, workerBlobURL: false });
      let data: { text: string };
      try { ({ data } = await worker.recognize(file)); } finally { await worker.terminate(); }
      const g = parsePack(data.text);
      if (g.name) setName(g.name);
      if (g.price) setPrice(String(g.price).replace('.', ','));
      if (g.weightG) setWeight(String(g.weightG));
      setScan(g.name || g.price || g.weightG ? 'done' : 'fail');
    } catch { setScan('fail'); }
  }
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
          <label class="btn btn-secondary small-btn scan-btn">{scan === 'load' ? 'Lecture en cours…' : 'Scanner le paquet (photo)'}<input type="file" accept="image/*" capture="environment" hidden aria-label="Photo du paquet" onChange={(e) => { const x = (e.target as HTMLInputElement).files?.[0]; if (x) void scanPhoto(x); }} /></label>
          {scan === 'load' && <p class="muted small">Premier scan : le lecteur (≈ 5 Mo) se télécharge depuis l’app puis reste sur l’appareil. La photo n’est jamais envoyée.</p>}
          {scan === 'done' && <p class="muted small">Lecture locale terminée : vérifie les champs, ils sont modifiables.</p>}
          {scan === 'fail' && <p class="muted small">Je n’ai rien pu lire de sûr (ou hors ligne au premier scan). Saisis les champs à la main.</p>}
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
