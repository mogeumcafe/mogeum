/** Recettes filtre à versements, avec leur source. Rien n'est inventé : chiffres publiés par leurs auteurs. */
export interface PourStep { label: string; /** Eau ajoutée à cette étape (g). */ addG: number; /** Début du versement, depuis le départ du chrono (s). */ atS: number; note?: string }
export interface PourRecipe { id: string; name: string; source: string; /** Geste après le premier versement : spirale (Hoffmann) ou au centre (4:6). */ gesture: 'spiral' | 'center'; coffeeG: number; waterG: number; steps: PourStep[]; note: string }

export const POUROVERS: PourRecipe[] = [
  {
    id: 'hoffmann', name: 'V60 Hoffmann', gesture: 'spiral', source: 'James Hoffmann, « The Ultimate V60 Technique »', coffeeG: 30, waterG: 500,
    note: 'Eau juste bouillie, mouture moyenne-fine. Après le dernier versement : remuer, tourner le dripper, laisser finir de couler (≈ 3 min 30).',
    steps: [
      { label: 'Bloom : mouille tout le café', addG: 60, atS: 0, note: 'Remue pour que tout soit mouillé.' },
      { label: 'Premier versement', addG: 240, atS: 45, note: 'Jusqu’à 300 g, en spirale douce.' },
      { label: 'Second versement', addG: 200, atS: 75, note: 'Jusqu’à 500 g.' }
    ]
  },
  {
    id: '46', name: 'Méthode 4:6', gesture: 'center', source: 'Tetsu Kasuya (champion du monde de brew 2016)', coffeeG: 20, waterG: 300,
    note: 'Les 2 premiers versements (40 %) règlent douceur et acidité ; les 3 suivants (60 %) règlent la force. Mouture moyenne-grosse.',
    steps: [0, 1, 2, 3, 4].map((i) => ({ label: `Versement ${i + 1} sur 5`, addG: 60, atS: i * 45 }))
  }
];

/** Eau cumulée visée après chaque étape. */
export const cumulative = (r: PourRecipe) => r.steps.reduce<number[]>((a, s) => [...a, (a[a.length - 1] ?? 0) + s.addG], []);
/** Étape à faire à l'instant t (s) : la dernière dont l'heure est passée. */
export const stepAt = (r: PourRecipe, t: number) => { let k = 0; r.steps.forEach((s, i) => { if (t >= s.atS) k = i; }); return k; };
