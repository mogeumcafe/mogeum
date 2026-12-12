/** Traduction pure (sans DOM ni état) : dictionnaire exact + gabarits à nombres. */
const WORDS: Record<string, string> = { boissons: 'drinks', 'boissons maison': 'home drinks', 'boissons à l’extérieur': 'drinks out', 'cette semaine': 'this week', 'ces 30 jours': 'in the last 30 days', 'cette année': 'this year' };
type Rule = [RegExp, (m: RegExpMatchArray) => string];
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
const RULES: Rule[] = [
  [/^(\d+) boissons? dans le carnet$/, (m) => `${m[1]} ${plural(+m[1], 'drink', 'drinks')} in the journal`],
  [/^(\d+) visites?$/, (m) => `${m[1]} ${plural(+m[1], 'visit', 'visits')}`],
  [/^(\d+) étapes?$/, (m) => `${m[1]} ${plural(+m[1], 'step', 'steps')}`],
  [/^(\d+) adresses?$/, (m) => `${m[1]} ${plural(+m[1], 'place', 'places')}`],
  [/^Encore (.+)$/, (m) => `${m[1].replace(/^(\d+) h (\d+)$/, '$1 h $2')} left`],
  [/^Prêt : à filtrer et servir$/, () => 'Ready: strain and serve'],
  [/^Chrono (\d+ s|\d+ min.*)$/, (m) => `Timer ${m[1]}`],
  [/^Lancer (\d+) h$/, (m) => `Start ${m[1]} h`],
  [/^(\d+) boissons?$/, (m) => `${m[1]} ${plural(+m[1], 'drink', 'drinks')}`],
  [/^Étape (\d+) sur (\d+)$/, (m) => `Step ${m[1]} of ${m[2]}`],
  [/^En retard de (\d+) jours?$/, (m) => `${m[1]} ${plural(+m[1], 'day', 'days')} overdue`],
  [/^Thé · (.+)$/, (m) => `Tea · ${m[1]}`],
  [/^· ([+−])(\d+) par rapport à la semaine précédente$/, (m) => `· ${m[1]}${m[2]} vs the previous week`],
  [/^· autant que la semaine précédente$/, () => '· same as the previous week'],
  [/^(\d+) de tes (\d+) (.+?) (cette semaine|ces 30 jours|cette année) (?:étaient|était) des lattes\.$/, (m) => `${m[1]} of your ${m[2]} ${WORDS[m[3]] ?? 'drinks'} ${WORDS[m[4]] ?? m[4]} were lattes.`],
  [/^Aucune de tes (\d+) (.+?) (cette semaine|ces 30 jours|cette année) n’était un latte\.$/, (m) => `None of your ${m[1]} ${WORDS[m[2]] ?? 'drinks'} ${WORDS[m[3]] ?? m[3]} was a latte.`],
  [/^Dernière sauvegarde il y a (\d+) jours$/, (m) => `Last backup ${m[1]} days ago`],
  [/^Aucune sauvegarde depuis (\d+) jours$/, (m) => `No backup for ${m[1]} days`],
  [/^(\d+) g · presque vide$/, (m) => `${m[1]} g · almost empty`]
];

let dict: Record<string, string> = {};
export const setDict = (d: Record<string, string>) => { dict = d; };
export const hasDict = () => Object.keys(dict).length > 0;

export function translate(s: string): string {
  const t = s.trim();
  if (!t) return s;
  const hit = dict[t] ?? RULES.reduce<string | undefined>((a, [re, fn]) => a ?? (re.test(t) ? fn(t.match(re)!) : undefined), undefined);
  return hit === undefined ? s : s.replace(t, hit);
}

