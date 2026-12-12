// Génère perso/mogeum-perso.json : une sauvegarde MOGEUM vide, avec mon matériel et mes réglages de départ.
// À importer dans Réglages > Importer. Attention : perso/mogeum-perso.json est SUIVI dans le dépôt public (choix assumé) : n'y mets rien de privé.
import { mkdirSync, writeFileSync } from 'node:fs';

const now = Date.now();
const gear = {
  own: { bambino: true, pdn: true, pdp: true, psn: true, psp: true, moka: true, kalita: true, tamper: true, balance: true, pichet: true, brosse: true, filtres: true },
  grinder: 0, basket: 'dn',
  baskets: { dn: [18, 36], dp: [16, 32], sn: [9, 18], sp: [8, 16] },
  autoTemp: 1, autoTex: 1,
  grind: { esp: 9, moka: 14, v60: 22, kalita: 23, piston: 28, aero: 16, chemex: 26, cold: 30 },
  temps: { filtre: 93, vert: 80, blanc: 85, oolong: 90, noir: 95, pu: 98, matcha: 78 },
  doses: { v60: 15, kalita: 16, moka: 15, piston: 30, aero: 15, chemex: 30, cold: 60 }
};
const task = (key, title, where, everyDays) => ({ key, title, where, everyDays, lastDoneAt: now });
const backup = {
  app: 'mogeum', version: 1, exportedAt: new Date(now).toISOString(), media: false,
  entries: [], beans: [], syrups: [],
  tasks: [
    task('rin', 'Rinçage de la tête de groupe', 'Bambino Plus · après chaque jour d’usage', 1),
    task('pf', 'Porte-filtre et paniers', 'Bambino Plus · chaque semaine', 7),
    task('det', 'Détartrage', 'Bambino Plus · tous les 2 à 3 mois', 75),
    task('eau', 'Filtre à eau', 'À remplacer tous les 3 mois', 90),
    task('meu', 'Nettoyage des meules', 'Timemore C5s ESP Pro · chaque mois', 30)
  ],
  settings: [{
    key: 'main', theme: 'auto', solid: false, reduceMotion: false, level: 'guide', presence: 'normal', defaultMilk: 'Entier',
    ramadanOffset: 0, eidOffset: 0, birthdays: [{ d: 21, m: 2 }, { d: 28, m: 2 }, { d: 6, m: 8 }], weather: false, firstRun: false
  }],
  kv: [
    { key: 'gear', value: gear },
    { key: 'favplaces', value: ['Bonjour Jacob', 'Tanat Victoria', 'Buddy Buddy', 'Joon'].map((name) => ({ name, city: 'Paris' })) }
  ]
};
mkdirSync('perso', { recursive: true });
writeFileSync('perso/mogeum-perso.json', JSON.stringify(backup, null, 2));
console.log('perso/mogeum-perso.json écrit');
