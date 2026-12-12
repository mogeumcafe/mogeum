import { useKv } from '../../db/kv';
import { PageHead } from '../../components/Controls';
import { Lemur } from '../../components/Lemur';
import { COUNTRIES, ITEMS, country, resolveLook, type Look, type Slot } from '../../domain/wardrobe';

const SLOTS: [Slot, string][] = [['head', 'Sur la tête'], ['face', 'Sur le visage'], ['neck', 'Autour du cou'], ['hand', 'En main']];

export function useLook(): [Look, (l: Look) => void] { return useKv<Look>('lemurlook', {}); }

/** Garde-robe perso : un thème par pays et des accessoires, mélangeables. Les fêtes gardent la priorité sur la tête. */
export function Wardrobe() {
  const [look, setLook] = useLook();
  const r = resolveLook(['gat'], look);
  const c = country(look.country);
  return (
    <div class="screen scr wardrobe">
      <PageHead title="Garde-robe" sub="Lemur-nim à ton goût" back={{ href: '#today', label: 'Aujourd’hui' }} />
      <div class="card pad" style="text-align:center"><Lemur size={200} costume={r.costume} flag={r.flag} />{c && <p class="muted small" style="margin:6px 0 0">« {c.line} »</p>}</div>
      <div class="lbl">Thème de pays</div>
      <div class="hscroll scr chips">
        <button class="chip" aria-pressed={!look.country} onClick={() => setLook({ ...look, country: undefined })}>Aucun</button>
        {COUNTRIES.map((x) => <button class="chip" aria-pressed={look.country === x.id} onClick={() => setLook({ ...look, country: x.id })}>{x.name}</button>)}
      </div>
      {SLOTS.map(([slot, label]) => (
        <section>
          <div class="lbl">{label}</div>
          <div class="hscroll scr chips">
            <button class="chip" aria-pressed={!look[slot]} onClick={() => setLook({ ...look, [slot]: undefined })}>{look.country && !look[slot] ? 'Selon le pays' : 'Rien'}</button>
            {ITEMS.filter((i) => i.slot === slot).map((i) => <button class="chip" aria-pressed={look[slot] === i.id} onClick={() => setLook({ ...look, [slot]: i.id })}>{i.name}</button>)}
          </div>
        </section>
      ))}
      <p class="muted small note">Les fêtes et la météo gardent la priorité pour la tête et les accessoires saisonniers ; tes lunettes, ton écharpe et ton objet en main restent.</p>
    </div>
  );
}
