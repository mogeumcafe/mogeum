import { useState } from 'preact/hooks';
import { db, now, useLive } from '../../state';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { monthWrapped } from '../../domain/wrapped';
import { loc } from '../../i18n';
import { useCustomAccessory, useLook, useMyThemes } from '../lemur/Wardrobe';
import { resolveLook } from '../../domain/wardrobe';

const eur = (n: number) => n.toFixed(2).replace('.', ',') + ' €';

/** Wrapped du mois : Lemur-nim présente, en cartes, tes vrais chiffres. Rien n'est affiché sans données. */
export function Wrapped() {
  const entries = useLive(() => db.entries.toArray()) ?? [];
  const beans = useLive(() => db.beans.toArray()) ?? [];
  const [look] = useLook(); const mine = useMyThemes(); const acc = useCustomAccessory();
  const worn = resolveLook(['gat'], look, mine);
  const w = monthWrapped(entries, beans, now.value, loc());
  const [msg, setMsg] = useState('');
  if (!w) return (
    <div class="screen scr wrapped"><PageHead title="Ton mois" sub="Wrapped" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad" style="text-align:center"><Lemur size={150} costume={worn.costume} flag={worn.flag} custom={acc} /><p class="muted">Pas encore de boisson ce mois-ci : le récap apparaît dès la première.</p></div></div>
  );
  const cards: { k: string; big: string; line: string }[] = [
    { k: 'Boissons', big: String(w.total), line: `sur ${w.daysActive} jour${w.daysActive > 1 ? 's' : ''} · ${w.home} à la maison, ${w.out} dehors` }
  ];
  if (w.topDrink) cards.push({ k: 'Ta boisson du mois', big: w.topDrink.name, line: `${w.topDrink.count} fois` });
  if (w.topPlace) cards.push({ k: 'Ton adresse du mois', big: w.topPlace.name, line: `${w.topPlace.count} passage${w.topPlace.count > 1 ? 's' : ''}` });
  if (w.gramsHome > 0) cards.push({ k: 'Grains à la maison', big: `${w.gramsHome} g`, line: w.cost ? `${eur(w.cost.total)} de matière première, ${eur(w.cost.avg)} par boisson (hors lait, eau, énergie, machine)` : 'Ajoute le prix et le poids de tes sachets pour voir le coût' });
  if (w.avgRating !== undefined) cards.push({ k: 'Note moyenne', big: String(w.avgRating).replace('.', ','), line: `sur ${w.ratedCount} boisson${w.ratedCount > 1 ? 's' : ''} notée${w.ratedCount > 1 ? 's' : ''}${w.ratedCount < 3 ? ' (encore peu pour conclure)' : ''}` });
  if (w.best) cards.push({ k: 'Ton meilleur moment', big: w.best.drink, line: `${w.best.rating} sur 5${w.best.place ? ` · ${w.best.place}` : ''}` });
  if (w.busiestDay && w.busiestDay.count > 1) cards.push({ k: 'Journée la plus chargée', big: `${w.busiestDay.count} boissons`, line: w.busiestDay.label });
  const summary = `MOGEUM · ${w.monthLabel}\n` + cards.map((c) => `${c.k} : ${c.big} (${c.line})`).join('\n');
  return (
    <div class="screen scr wrapped">
      <PageHead title="Ton mois" sub={w.monthLabel} back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad" style="text-align:center"><Lemur size={170} costume={worn.costume} flag={worn.flag} custom={acc} /><p class="hd" style="font-size:22px;margin:6px 0 0">Voici ton mois, {w.total > 20 ? 'bien rempli' : 'en douceur'}.</p></div>
      {cards.map((c) => (
        <div class="card pad wrapped-card"><div class="muted small">{c.k}</div><div class="hd wrapped-big">{c.big}</div><div class="muted small">{c.line}</div></div>
      ))}
      <button class="btn btn-secondary" style="width:100%" onClick={() => { void navigator.clipboard?.writeText(summary); setMsg('Résumé copié.'); }}>Copier le résumé</button>
      <a class="btn btn-secondary" style="width:100%;margin-top:8px" href="#studio">Faire une carte à partager</a>
      {msg && <p class="muted small" role="status">{msg}</p>}
    </div>
  );
}
