/** Liens directs pour l'app Raccourcis d'iPhone : chaque lien ouvre une action de l'app (rien ne sort de l'appareil). */
export type DeepLink =
  | { kind: 'noter'; place?: string; price?: string; pastry?: string }
  | { kind: 'preparer' }
  | { kind: 'sachet'; name?: string; price?: string; weight?: string }
  | { kind: 'minuteur'; name: string; hours: number }
  | { kind: 'adresse'; name: string; city?: string; coord?: [number, number] }
  | { kind: 'entretien' };

const clean = (v: string | null, max: number) => { const s = (v ?? '').replace(/[<>]/g, '').trim().slice(0, max); return s || undefined; };
const numStr = (v: string | null) => { const s = (v ?? '').trim().replace(/[^0-9.,]/g, '').slice(0, 8); return s || undefined; };

export function parseDeepLink(hash: string): DeepLink | null {
  const [h, q = ''] = hash.replace(/^#/, '').split('?');
  const p = new URLSearchParams(q);
  switch (h) {
    case 'noter': return { kind: 'noter', place: clean(p.get('lieu'), 80), price: numStr(p.get('prix')), pastry: clean(p.get('patisserie'), 40) };
    case 'preparer': return { kind: 'preparer' };
    case 'sachet': return { kind: 'sachet', name: clean(p.get('nom'), 60), price: numStr(p.get('prix')), weight: numStr(p.get('poids')) };
    case 'minuteur': {
      const hours = parseFloat((p.get('h') ?? '').replace(',', '.'));
      if (!Number.isFinite(hours) || hours <= 0 || hours > 48) return null;
      return { kind: 'minuteur', name: clean(p.get('nom'), 40) ?? 'Minuteur', hours };
    }
    case 'adresse': {
      const name = clean(p.get('nom'), 80); if (!name) return null;
      const lat = parseFloat((p.get('lat') ?? '').replace(',', '.')), lng = parseFloat((p.get('lng') ?? '').replace(',', '.'));
      const ok = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180;
      return { kind: 'adresse', name, city: clean(p.get('ville'), 40), coord: ok ? [Math.round(lat * 1000) / 1000, Math.round(lng * 1000) / 1000] : undefined };
    }
    case 'entretien': return { kind: 'entretien' };
    default: return null;
  }
}

export interface ShortcutRecipe { id: string; title: string; what: string; path: string; example?: string }
/** Catalogue montré dans l'écran « Raccourcis » (le chemin se complète avec l'adresse de l'app). */
export const SHORTCUTS: ShortcutRecipe[] = [
  { id: 'noter', title: 'Noter vite dehors', what: 'Ouvre Préparer en mode extérieur.', path: '#noter', example: '#noter?lieu=Tanat%20Victoria&prix=4,5' },
  { id: 'preparer', title: 'Préparer', what: 'Ouvre la feuille Préparer.', path: '#preparer' },
  { id: 'sachet', title: 'Enregistrer un sachet', what: 'Ouvre Stock avec le formulaire de paquet prêt (nom, prix, poids).', path: '#sachet', example: '#sachet?nom=Kenya%20AA&prix=15&poids=250' },
  { id: 'cold', title: 'Minuteur cold brew 14 h', what: 'Lance un minuteur de 14 h, visible sur l’accueil.', path: '#minuteur?nom=Cold%20brew&h=14' },
  { id: 'adresse', title: 'Ajouter une adresse depuis Plans ou Maps', what: 'Dans la feuille de partage de Plans ou Maps : ajoute le lieu à tes adresses préférées, avec sa position.', path: '#adresse?nom=Joon&ville=Paris&lat=48.865&lng=2.349' },
  { id: 'entretien', title: 'Entretien', what: 'Ouvre Matériel et entretien.', path: '#entretien' }
];
