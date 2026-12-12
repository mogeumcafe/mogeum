import type { Bean, Cat, Entry } from '../domain/types';
import type { MyRecipe } from '../domain/myrecipes';

export interface Recipe {
  id: string; name: string; family: 'cafe' | 'the' | 'autre'; cat: Cat; color: string;
  /** Une de ces machines/méthodes est requise (au moins une possédée). */
  any: string[];
  /** Outils en plus (tous requis). */
  tools: string[];
  summary: string; steps: string[]; pastry: string;
  /** Quantités de départ réglables (« À ta façon ») : café en g, lait et sirop en ml. */
  amounts?: Amounts;
  /** Geste de latte art conseillé (ouvre le guide animé). */
  art?: 'heart' | 'rosetta' | 'tulip';
}
export interface Amounts { coffeeG?: number; milkMl?: number; syrupMl?: number }

const L = '--lat', E = '--esp', F = '--fil', I = '--ice', T = '--lil';
export const RECIPES: Recipe[] = [
  { id: 'espresso', name: 'Espresso', family: 'cafe', cat: 'espresso', color: E, any: ['bambino'], tools: ['balance', 'tamper'], summary: '18 g → 36 g · 25 – 30 s', steps: ['Mouds 18 g, mouture espresso.', 'Tasse et tasse le café bien à plat.', 'Lance l’extraction : environ 36 g en 25 à 30 s.'], pastry: 'Cookie', amounts: { coffeeG: 18 } },
  { id: 'cortado', name: 'Cortado', family: 'cafe', cat: 'latte', color: L, any: ['bambino'], tools: ['balance', 'pichet'], summary: 'Espresso + lait chaud 60 ml', steps: ['Prépare un espresso.', 'Chauffe 60 ml de lait.', 'Verse à parts égales.'], pastry: 'Croissant', amounts: { coffeeG: 18, milkMl: 60 } },
  { id: 'cappuccino', name: 'Cappuccino', family: 'cafe', cat: 'latte', color: L, any: ['bambino'], tools: ['pichet'], summary: 'Espresso + 120 ml de lait mousseux', steps: ['Prépare un espresso.', 'Texture 120 ml de lait avec une mousse épaisse.', 'Verse en gardant la mousse en dernier.'], pastry: 'Croissant', amounts: { coffeeG: 18, milkMl: 120, syrupMl: 0 }, art: 'heart' },
  { id: 'flatwhite', name: 'Flat white', family: 'cafe', cat: 'latte', color: L, any: ['bambino'], tools: ['pichet'], summary: 'Double espresso + 150 ml de lait velouté', steps: ['Prépare un double espresso.', 'Texture le lait en microbulles.', 'Verse en un filet régulier.'], pastry: 'Cheesecake', amounts: { coffeeG: 18, milkMl: 150, syrupMl: 0 }, art: 'tulip' },
  { id: 'latte', name: 'Latte', family: 'cafe', cat: 'latte', color: L, any: ['bambino'], tools: ['pichet'], summary: 'Espresso + 200 ml de lait', steps: ['Prépare un espresso.', 'Chauffe le lait (Auto ou à la main).', 'Verse, avec ou sans sirop.'], pastry: 'Donut', amounts: { coffeeG: 18, milkMl: 200, syrupMl: 0 }, art: 'rosetta' },
  { id: 'latteice', name: 'Latte glacé', family: 'cafe', cat: 'latte', color: I, any: ['bambino'], tools: [], summary: 'Espresso + lait froid + glaçons', steps: ['Prépare un espresso.', 'Remplis le verre de glaçons et de lait froid.', 'Verse l’espresso.'], pastry: 'Cookie', amounts: { coffeeG: 18, milkMl: 150, syrupMl: 0 } },
  { id: 'moka', name: 'Café moka', family: 'cafe', cat: 'filtre', color: E, any: ['moka'], tools: [], summary: 'Mouture moka · 15 g pour 3 tasses', steps: ['Remplis le bas d’eau chaude sous la soupape.', 'Ajoute le café sans tasser.', 'Chauffe doucement, arrête dès le gargouillement.'], pastry: 'Cake' },
  { id: 'v60', name: 'V60 Hario', family: 'cafe', cat: 'filtre', color: F, any: ['v60h'], tools: ['filtres', 'balance'], summary: '15 g · 240 g d’eau à 93 °C', steps: ['Rince le filtre.', 'Fais infuser 30 s avec 40 g d’eau.', 'Verse le reste en spirale jusqu’à 240 g, total ≈ 2 min 45.'], pastry: 'Cookie' },
  { id: 'kalitawave', name: 'Kalita Wave', family: 'cafe', cat: 'filtre', color: F, any: ['kalita'], tools: ['filtres', 'balance'], summary: '16 g · 256 g d’eau', steps: ['Rince le filtre.', 'Pré-infusion 40 g, 30 s.', 'Verse par pulses jusqu’à 256 g.'], pastry: 'Cake' },
  { id: 'piston', name: 'Piston', family: 'cafe', cat: 'filtre', color: F, any: ['piston'], tools: [], summary: '30 g · 450 g · 4 min', steps: ['Mouture grosse.', 'Verse toute l’eau, attends 4 min.', 'Casse la croûte, filtre doucement.'], pastry: 'Croissant' },
  { id: 'aero', name: 'AeroPress', family: 'cafe', cat: 'filtre', color: F, any: ['aero'], tools: ['balance'], summary: '15 g · 200 g · 2 min', steps: ['Rince le filtre.', 'Verse l’eau, remue, attends 1 min 30.', 'Presse doucement.'], pastry: 'Cookie' },
  { id: 'chemex', name: 'Chemex', family: 'cafe', cat: 'filtre', color: F, any: ['chemex'], tools: ['balance', 'filtres'], summary: '30 g · 480 g d’eau', steps: ['Rince le filtre épais.', 'Pré-infusion 60 g, 45 s.', 'Verse lentement jusqu’à 480 g.'], pastry: 'Gâteau' },
  { id: 'cold', name: 'Cold brew', family: 'cafe', cat: 'filtre', color: I, any: ['cold'], tools: [], summary: '60 g pour 960 g · 12 à 16 h au frais', steps: ['Mélange café grossier et eau froide.', 'Laisse 12 à 16 h au réfrigérateur.', 'Filtre et sers sur glaçons.'], pastry: 'Donut' },
  { id: 'chai', name: 'Chai latte', family: 'the', cat: 'autre', color: T, any: ['pichet', 'casserole'], tools: [], summary: 'Thé noir épicé + lait chaud', amounts: { milkMl: 150, syrupMl: 0 }, steps: ['Infuse 4 g de thé noir avec cardamome, cannelle et gingembre, 4 min.', 'Ajoute 150 ml de lait chaud.', 'Sucre à ton goût.'], pastry: 'Cookie' },
  { id: 'thementhe', name: 'Thé à la menthe', family: 'the', cat: 'autre', color: F, any: ['theiere'], tools: ['bouil'], summary: 'Thé vert + menthe fraîche', steps: ['Rince 4 g de thé vert gunpowder.', 'Ajoute la menthe et l’eau à 90 °C.', 'Infuse 4 min, sucre à volonté.'], pastry: 'Cake' },
  { id: 'gongfu', name: 'Thé gongfu', family: 'the', cat: 'autre', color: T, any: ['gaiwan'], tools: ['bouil'], summary: '5 g · 100 ml · infusions courtes', steps: ['Rince les feuilles.', 'Infuse 15 à 30 s à la première, rallonge à chaque passage.', 'Garde les feuilles pour 5 à 8 infusions.'], pastry: 'Cake' },
  { id: 'matcha', name: 'Matcha', family: 'the', cat: 'autre', color: F, any: ['fouet'], tools: ['bouil'], summary: '2 g · 70 ml à 78 °C', steps: ['Tamise 2 g de matcha.', 'Ajoute 70 ml d’eau à 78 °C.', 'Fouette en M jusqu’à une fine mousse.'], pastry: 'Cheesecake' },
  { id: 'matchalatte', name: 'Matcha latte', family: 'the', cat: 'autre', color: F, any: ['fouet'], tools: ['bouil'], summary: 'Matcha fouetté + lait chaud', amounts: { milkMl: 200, syrupMl: 0 }, steps: ['Tamise le matcha dans un bol et ajoute un peu d’eau chaude (78 °C).', 'Fouette en M jusqu’à une fine mousse, sans grumeaux.', 'Verse le lait chaud (ou froid sur glaçons) et sucre à ton goût.'], pastry: 'Cheesecake' },
  { id: 'ubelatte', name: 'Ube latte', family: 'the', cat: 'autre', color: T, any: ['pichet', 'casserole'], tools: [], summary: 'Ube en poudre + lait chaud', amounts: { milkMl: 200, syrupMl: 0 }, steps: ['Délaye la poudre d’ube dans un peu de lait tiède, jusqu’à une pâte lisse.', 'Chauffe le reste du lait et mélange.', 'Sucre à ton goût, sers chaud ou sur glaçons.'], pastry: 'Donut' },
  { id: 'bubbletea', name: 'Bubble tea', family: 'the', cat: 'autre', color: T, any: ['bouil', 'theiere'], tools: [], summary: 'Thé noir + lait + perles de tapioca', amounts: { milkMl: 150, syrupMl: 0 }, steps: ['Cuis les perles de tapioca selon le paquet, puis rince-les à l’eau froide.', 'Infuse un thé noir fort et laisse-le refroidir.', 'Dans un grand verre : perles, glaçons, thé, lait et sirop. Remue et sers avec une grosse paille.'], pastry: 'Cookie' },
  { id: 'theenoir', name: 'Thé noir', family: 'the', cat: 'autre', color: T, any: ['theiere', 'infuseur'], tools: ['bouil'], summary: 'Infusion à 95 °C · 3 à 5 min', steps: ['Chauffe l’eau à 95 °C.', 'Infuse les feuilles 3 à 5 min : plus long, plus corsé et plus amer.', 'Retire les feuilles et sers, avec ou sans lait.'], pastry: 'Cake' }
];

/** Recettes d'une famille (ou toutes) avec leur statut. Le matériel manquant ne masque rien, sauf sur demande (`only`). */
export function listRecipes(fam: 'tout' | 'cafe' | 'the', own: Record<string, boolean>, only = false): { r: Recipe; s: { can: boolean; missing: string[] } }[] {
  return RECIPES.filter((r) => fam === 'tout' || r.family === fam).map((r) => ({ r, s: recipeStatus(r, own) })).filter((x) => !only || x.s.can);
}

/** Copie une recette préréglée dans « Mes recettes », avec les quantités réglées. */
export function duplicateRecipe(r: Recipe, a: Amounts | undefined, at: number): MyRecipe {
  const q = [a?.coffeeG !== undefined && `café ${a.coffeeG} g`, a?.milkMl !== undefined && `lait ${a.milkMl} ml`, a?.syrupMl ? `sirop ${a.syrupMl} ml` : ''].filter(Boolean).join(', ');
  const steps = r.steps.map((text) => ({ text }));
  if (q) steps.unshift({ text: `Quantités : ${q}.` });
  return { id: String(at), name: `${r.name} (copie)`, createdAt: at, cat: r.cat, steps };
}

/** Entrée du carnet pour « Juste enregistrer » : le café n'est décompté que pour un café, avec la dose réglée ou celle de l'outil. */
export function recipeEntry(r: Recipe, a: Amounts | undefined, bean: Bean | undefined, dose: number | undefined, at: number): Entry {
  const g = r.cat === 'espresso' || r.cat === 'latte' || r.cat === 'filtre' ? a?.coffeeG ?? dose : undefined;
  return { at, drink: r.name, cat: r.cat, where: 'home', beanId: g && bean ? bean.id : undefined, doseG: g && bean ? g : undefined };
}

/** Une recette est faisable si une des machines requises est possédée et tous les outils en plus aussi. */
export function recipeStatus(r: Recipe, own: Record<string, boolean>): { can: boolean; missing: string[] } {
  const missing = r.tools.filter((t) => !own[t]);
  if (!r.any.some((a) => own[a])) missing.unshift(r.any[0]);
  return { can: missing.length === 0, missing };
}
