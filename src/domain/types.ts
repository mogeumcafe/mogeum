export type Cat = 'latte' | 'espresso' | 'filtre' | 'autre';
export type Where = 'home' | 'out';
export type Level = 'guide' | 'expert';
export type Theme = 'auto' | 'light' | 'dark';

export interface Entry {
  id?: number;
  at: number; // ms
  drink: string;
  cat: Cat;
  iced?: boolean;
  where: Where;
  place?: string;
  beanId?: number;
  doseG?: number;
  yieldG?: number;
  timeS?: number;
  grind?: number;
  milkType?: string;
  milkAuto?: boolean;
  syrupId?: number;
  syrupMl?: number;
  pastry?: string;
  pastryPrice?: number;
  /** Visite à plusieurs éléments (dehors) : les entrées d'une même visite partagent cet identifiant. */
  visitId?: string;
  /** Servi à un invité : décompte le stock, mais ne compte pas dans mes habitudes ni mes classements. */
  guest?: boolean;
  /** Panier utilisé (id du matériel) : un panier pressurisé change le conseil de mouture. */
  basket?: string;
  /** Motif de latte art tenté (guide de la préparation). */
  art?: string;
  /** Champs perso (« Mes champs ») : nom → valeur. */
  extra?: Record<string, string>;
  price?: number;
  note?: string;
  rating?: number;
  /** Ressenti en bouche (puces du bilan). */
  taste?: string[];
  /** Temps relevés par l'assistant, voie par voie, et temps total de la préparation. */
  timings?: Timing[];
  totalMs?: number;
}

export interface Timing { kind: string; label: string; ms: number }

export interface Bean {
  id?: number;
  family: 'cafe' | 'the';
  name: string;
  origin: string;
  roaster: string;
  price: number;
  weightG: number;
  remainingG: number;
  doseG: number;
  roastedOn?: string;
  openedOn?: string;
  color: string;
  // thé
  type?: string; tempC?: number; timeS?: number; infusions?: number;
  altitude?: string; variety?: string; harvest?: string;
  /** Process (lavé, natural…), notes de dégustation et date limite (AAAA-MM-JJ). */
  process?: string; notes?: string; bestBefore?: string;
  photo?: Blob;
  /** Sachet rangé dans les archives (un sachet vide y va aussi). */
  archived?: boolean;
}

export interface Syrup {
  id?: number;
  name: string;
  brand: string;
  price: number;
  volumeMl: number;
  remainingMl: number;
  doseMl: number;
  color: string;
  /** Parfum, notes et date limite de consommation (AAAA-MM-JJ). */
  flavor?: string; notes?: string; bestBefore?: string;
  photo?: Blob;
}

export interface MaintTask {
  id?: number;
  key: string;
  title: string;
  where: string;
  everyDays: number;
  lastDoneAt: number;
}

export interface Settings {
  key: 'main';
  theme: Theme;
  solid: boolean;
  reduceMotion: boolean;
  level: Level;
  presence: 'sobre' | 'normal' | 'farceur';
  /** Langue de l'interface (français par défaut). */
  lang?: 'fr' | 'en';
  defaultMilk: string;
  forcedContext?: string; // démo / test
  ramadanOffset: number;
  eidOffset: number;
  birthdays: { d: number; m: number }[]; // m = 0..11
  weather: boolean; // météo réelle (position arrondie, demandée une fois)
  firstRun: boolean;
  customFetes?: CustomFete[];
  tempUnit?: 'c' | 'f';
  accent?: string; // couleur d’accent libre (#RRGGBB)
  fetesOff?: string[]; // fêtes intégrées désactivées
}

export interface CustomFete {
  id: string;
  name: string;
  /** fixed : chaque année à une date ; range : période annuelle ; weekday : « dernier vendredi de novembre ». */
  kind: 'fixed' | 'range' | 'weekday';
  month: number; day: number;
  endMonth?: number; endDay?: number;
  nth?: number; weekday?: number;
  lead: number; // jours d’avance
  costume: string; fx: string; bg: number; // index de fond
  picks: string[];
  enabled: boolean;
}

export type MaintMood = 'happy' | 'ok' | 'worry' | 'angry';
