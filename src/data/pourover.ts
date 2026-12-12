/** Recettes filtre à versements, avec leur source. Rien n'est inventé : chiffres publiés par leurs auteurs. */
export interface PourStep {
  label: string; /** Eau ajoutée à cette étape (g). */ addG: number; /** Début du versement, depuis le départ du chrono (s). */ atS: number; note?: string;
  /** Nom court affiché dans le bloc de l'étape. */ name?: string; /** Consigne du geste. */ text?: string; /** Repères du geste (puces). */ reps?: string[];
  /** Durée du versement (s), reprise de la maquette ; sert au poids qui monte et au repère sur le trajet. */ durS?: number;
  /** Remuer juste après ce versement (bloom). */ stir?: boolean; /** Afficher un débit déduit (g/s), à ajuster. */ flow?: boolean;
}
export interface PourRecipe {
  id: string; name: string; source: string; /** Geste après le premier versement : spirale (Hoffmann) ou au centre (4:6). */ gesture: 'spiral' | 'center'; coffeeG: number; waterG: number; steps: PourStep[]; note: string;
  /** Rappel de mouture et d'eau (la source est ajoutée à l'affichage). */ reminder?: string; /** Consigne après le dernier versement. */ finish?: string;
  /** Fin de la frise (s), quand la source donne une durée totale. */ endS?: number;
}

export const POUROVERS: PourRecipe[] = [
  {
    id: 'hoffmann', name: 'V60 Hoffmann', gesture: 'spiral', source: 'James Hoffmann, « The Ultimate V60 Technique »', coffeeG: 30, waterG: 500, endS: 210,
    reminder: 'Mouture moyenne-fine · eau juste bouillie · 30 g de café, 500 g d’eau.',
    finish: 'Remue, tourne le dripper, laisse finir de couler (≈ 3 min 30).',
    note: 'Eau juste bouillie, mouture moyenne-fine. Après le dernier versement : remuer, tourner le dripper, laisser finir de couler (≈ 3 min 30).',
    steps: [
      { label: 'Bloom : mouille tout le café', name: 'Bloom', addG: 60, atS: 0, durS: 12, stir: true, note: 'Remue pour que tout soit mouillé.', text: 'Verse doucement au centre pour mouiller tout le café, puis remue.', reps: ['Jet fin et bas', 'Tout le café mouillé'] },
      { label: 'Premier versement', name: 'Premier versement', addG: 240, atS: 45, durS: 30, flow: true, note: 'Jusqu’à 300 g, en spirale douce.', text: 'En spirale douce, du centre vers l’extérieur.', reps: ['Jet fin et bas', 'Ne touche pas le bord'] },
      { label: 'Second versement', name: 'Second versement', addG: 200, atS: 75, durS: 25, note: 'Jusqu’à 500 g.', text: 'Même spirale douce, du centre vers l’extérieur, jusqu’à 500 g.', reps: ['Jet fin et bas', 'Ne touche pas le bord'] }
    ]
  },
  {
    id: '46', name: 'Méthode 4:6', gesture: 'center', source: 'Tetsu Kasuya (champion du monde de brew 2016)', coffeeG: 20, waterG: 300,
    reminder: 'Mouture moyenne-grosse · 20 g de café, 300 g d’eau.',
    finish: 'Attends que tout le café ait fini de couler.',
    note: 'Les 2 premiers versements (40 %) règlent douceur et acidité ; les 3 suivants (60 %) règlent la force. Mouture moyenne-grosse.',
    steps: [0, 1, 2, 3, 4].map((i) => ({
      label: `Versement ${i + 1} sur 5`, name: i < 2 ? 'Règle douceur et acidité' : 'Règle la force', addG: 60, atS: i * 45, durS: 12,
      text: 'Au centre, un filet fin et régulier, sans toucher le bord du filtre, puis attends l’heure suivante.', reps: ['Filet fin et régulier', 'Ne touche pas le bord']
    }))
  }
];

/** Eau cumulée visée après chaque étape. */
export const cumulative = (r: PourRecipe) => r.steps.reduce<number[]>((a, s) => [...a, (a[a.length - 1] ?? 0) + s.addG], []);
/** Étape à faire à l'instant t (s) : la dernière dont l'heure est passée. */
export const stepAt = (r: PourRecipe, t: number) => { let k = 0; r.steps.forEach((s, i) => { if (t >= s.atS) k = i; }); return k; };
/** Durée d'un versement (s) : celle de la maquette, 12 s sinon. */
export const pourDur = (s: PourStep) => s.durS ?? 12;

/** Même recette avec une autre dose de café et/ou d'eau : les versements gardent leurs proportions, le dernier absorbe l'arrondi. */
export function scalePour(r: PourRecipe, coffeeG: number, waterG: number): PourRecipe {
  if (coffeeG === r.coffeeG && waterG === r.waterG) return r;
  const f = waterG / r.waterG; let acc = 0;
  const steps = r.steps.map((s, i) => { const add = i === r.steps.length - 1 ? Math.max(0, waterG - acc) : Math.round(s.addG * f); acc += add; return { ...s, addG: add }; });
  return { ...r, coffeeG, waterG, steps };
}
