import { useEffect, useRef, useState } from 'preact/hooks';
import { Peek } from '../../components/Peek';
import { db, useLive } from '../../state';
import { PageHead, Segmented, Switch } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { LogoMark } from '../../components/Logo';
import { BGS } from '../../data/fetes';
import { drawCard, svgToImage, type Corner, type Fmt, type Style } from './render';

const CORNERS: [Corner, string][] = [['tl', 'Haut gauche'], ['tr', 'Haut droite'], ['bl', 'Bas gauche'], ['br', 'Bas droite']];

export default function Studio() {
  const entries = useLive(() => db.entries.orderBy('at').reverse().limit(30).toArray()) ?? [];
  const [selId, setSelId] = useState<number | null>(() => Number(localStorage.getItem('mogeum-share-id')) || null);
  const entry = entries.find((e) => e.id === selId) ?? entries[0];
  const [fmt, setFmt] = useState<Fmt>('portrait');
  const [style, setStyle] = useState<Style>('signature');
  const [bg, setBg] = useState(0);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [lemurOn, setLemurOn] = useState(false), [lemurC, setLemurC] = useState<Corner>('br');
  const [logoOn, setLogoOn] = useState(false), [logoC, setLogoC] = useState<Corner>('tl');
  const [zoom, setZoom] = useState(1), [offX, setOffX] = useState(0), [offY, setOffY] = useState(0);
  const [msg, setMsg] = useState('');
  const cv = useRef<HTMLCanvasElement>(null);
  const lemurRef = useRef<HTMLDivElement>(null), logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!entry || !cv.current) return;
    let live = true;
    (async () => {
      await Promise.all([document.fonts.load('96px Jua'), document.fonts.load('600 38px Inter')]).catch(() => {});
      const lemur = lemurOn && lemurRef.current ? await svgToImage(lemurRef.current.querySelector('svg')!) : null;
      const logo = logoOn && logoRef.current ? await svgToImage(logoRef.current.querySelector('svg')!, photo ? '#FFFFFF' : '#1C1A24') : null;
      if (!live || !cv.current) return;
      drawCard(cv.current, { entry, fmt, style, bg: BGS[bg].light, photo: photo ?? undefined, zoom, offX, offY, lemur: lemur && { img: lemur, corner: lemurC }, logo: logo && { img: logo, corner: logoC } });
    })();
    return () => { live = false; };
  }, [entry?.id, fmt, style, bg, photo, zoom, offX, offY, lemurOn, lemurC, logoOn, logoC]);

  function onPhoto(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0]; if (!f) return;
    const img = new Image(); img.onload = () => setPhoto(img); img.src = URL.createObjectURL(f);
  }
  async function share() {
    const c = cv.current; if (!c) return;
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, 'image/png'));
    if (!blob) return;
    const file = new File([blob], 'mogeum.png', { type: 'image/png' });
    try {
      if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); setMsg('Partagé.'); return; }
    } catch { setMsg('Partage annulé.'); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mogeum.png'; a.click(); setMsg('Image enregistrée.');
  }

  if (!entry) return <div class="screen scr"><PageHead title="Studio" back={{ href: '#journal', label: 'Carnet' }} /><div class="card pad muted">Enregistre d’abord une boisson.</div></div>;
  const corner = (v: Corner, on: (c: Corner) => void, label: string) => <select aria-label={label} value={v} onChange={(e) => on((e.target as HTMLSelectElement).value as Corner)}>{CORNERS.map(([k, n]) => <option value={k}>{n}</option>)}</select>;
  return (
    <div class="screen scr studio">
      <PageHead title="Studio" sub="Carte de partage" back={{ href: '#journal', label: 'Carnet' }} />
      <div class="hscroll scr chips">{entries.slice(0, 12).map((e) => <button class="chip" aria-pressed={e.id === entry.id} onClick={() => { setSelId(e.id!); localStorage.setItem('mogeum-share-id', String(e.id)); }}>{e.drink}</button>)}</div>
      <div class="studio-preview"><canvas ref={cv} aria-label="Aperçu de la carte" /></div>
      <Peek min="farceur" />
      <div class="card pad">
        <div class="lbl">Format</div>
        <Segmented value={fmt} onChange={(v) => setFmt(v as Fmt)} options={[['portrait', 'Portrait'], ['carre', 'Carré'], ['story', 'Story']]} />
        <div class="lbl">Carte</div>
        <Segmented value={style} onChange={(v) => setStyle(v as Style)} options={[['photo', 'Photo seule'], ['signature', 'Signature'], ['tags', 'Tags verre']]} />
        <div class="lbl">Fond et photo</div>
        <div class="hscroll scr chips">{BGS.map((b, i) => <button class="chip" aria-pressed={bg === i} onClick={() => setBg(i)}>{b.name}</button>)}</div>
        <div class="set-actions"><label class="btn btn-secondary grow" style="cursor:pointer">{photo ? 'Changer la photo' : 'Ajouter ma photo'}<input type="file" accept="image/*" class="sr-only" onChange={onPhoto} /></label>{photo && <button class="btn btn-secondary" onClick={() => setPhoto(null)}>Retirer</button>}</div>
        {photo && (<>
          <div class="lbl">Cadrage de la photo</div>
          <label class="edit-field"><span class="muted tiny">Zoom</span><input type="range" min="1" max="3" step="0.05" value={zoom} aria-label="Zoom de la photo" onInput={(e) => setZoom(Number((e.target as HTMLInputElement).value))} /></label>
          <label class="edit-field"><span class="muted tiny">Gauche / droite</span><input type="range" min="-1" max="1" step="0.05" value={offX} aria-label="Décalage horizontal" onInput={(e) => setOffX(Number((e.target as HTMLInputElement).value))} /></label>
          <label class="edit-field"><span class="muted tiny">Haut / bas</span><input type="range" min="-1" max="1" step="0.05" value={offY} aria-label="Décalage vertical" onInput={(e) => setOffY(Number((e.target as HTMLInputElement).value))} /></label>
          <button class="btn btn-secondary small-btn" onClick={() => { setZoom(1); setOffX(0); setOffY(0); }}>Recentrer</button>
        </>)}
        <div class="lbl">En option</div>
        <div class="syrup-row"><span class="grow"><b>Lemur-nim</b></span>{lemurOn && corner(lemurC, setLemurC, 'Coin de Lemur-nim')}<Switch checked={lemurOn} onChange={setLemurOn} label="Lemur-nim" /></div>
        <div class="syrup-row"><span class="grow"><b>Petit logo MOGEUM</b></span>{logoOn && corner(logoC, setLogoC, 'Coin du logo')}<Switch checked={logoOn} onChange={setLogoOn} label="Logo MOGEUM" /></div>
        <button class="btn btn-primary" style="width:100%;margin-top:12px" onClick={share}>Partager l’image</button>
        {msg && <p class="muted small" role="status">{msg}</p>}
      </div>
      <div class="sr-only" aria-hidden="true"><div ref={lemurRef}><Lemur size={200} /></div><div ref={logoRef}><LogoMark size={160} /></div></div>
    </div>
  );
}
