import type { MogeumDB } from './schema';
import { defaultSettings } from './schema';
import type { Entry } from '../domain/types';

const DAY = 86_400_000;
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Données de démonstration réalistes : ~6 mois de carnet, 3 cafés, 4 sirops, entretien. */
export async function seedDemo(db: MogeumDB, now = Date.now(), days = 180) {
  await db.transaction('rw', [db.entries, db.beans, db.syrups, db.tasks, db.settings, db.kv], async () => {
    await Promise.all([db.entries.clear(), db.beans.clear(), db.syrups.clear(), db.tasks.clear()]);
    await db.kv.delete('identities'); // les identités pointent vers des ids de sachets qui n'existent plus
    const beanIds = await db.beans.bulkAdd([
      { family: 'cafe', name: 'Ethiopia Guji', origin: 'Éthiopie · Guji', roaster: 'Torréfacteur Mangwon', price: 14.9, weightG: 250, remainingG: 142, doseG: 18, roastedOn: '2026-11-24', openedOn: '2026-11-27', color: '#FF8A5C' },
      { family: 'cafe', name: 'Colombia Huila', origin: 'Colombie · Huila', roaster: 'Maison du grain', price: 13.5, weightG: 250, remainingG: 96, doseG: 18, roastedOn: '2026-11-30', openedOn: '2026-12-01', color: '#1FBF9B' },
      { family: 'cafe', name: 'Brazil Fazenda', origin: 'Brésil · Mogiana', roaster: 'Torréfacteur Mangwon', price: 12.4, weightG: 250, remainingG: 24, doseG: 18, roastedOn: '2026-11-02', openedOn: '2026-11-12', color: '#8E6BFF' }
    ], { allKeys: true });
    await db.beans.bulkAdd([
      { family: 'the', name: 'Tieguanyin', origin: 'Chine · Anxi', roaster: 'Salon Hwa', price: 18.5, weightG: 100, remainingG: 62, doseG: 5, color: '#8E6BFF', type: 'Oolong', tempC: 90, timeS: 180, infusions: 6, altitude: '900 m', variety: 'Tieguanyin', harvest: 'printemps 2026' },
      { family: 'the', name: 'Sencha', origin: 'Japon · Shizuoka', roaster: 'Maison du thé', price: 12.9, weightG: 100, remainingG: 84, doseG: 4, color: '#1FBF9B', type: 'Thé vert', tempC: 75, timeS: 90, infusions: 3, altitude: '400 m', variety: 'Yabukita', harvest: 'mai 2026' },
      { family: 'the', name: 'Assam', origin: 'Inde · Assam', roaster: 'Maison du thé', price: 9.9, weightG: 100, remainingG: 40, doseG: 4, color: '#E8456B', type: 'Thé noir', tempC: 95, timeS: 240, infusions: 2, harvest: 'été 2026' }
    ]);
    const syrupIds = await db.syrups.bulkAdd([
      { name: 'Vanille', brand: 'Atelier du Sirop', price: 9.9, volumeMl: 700, remainingMl: 60, doseMl: 15, color: '#FFC857' },
      { name: 'Noisette', brand: 'Atelier du Sirop', price: 9.9, volumeMl: 700, remainingMl: 410, doseMl: 15, color: '#C98259' },
      { name: 'Cannelle', brand: 'Atelier du Sirop', price: 10.5, volumeMl: 700, remainingMl: 520, doseMl: 15, color: '#E8456B' },
      { name: 'Pain d’épices', brand: 'Atelier du Sirop', price: 10.9, volumeMl: 700, remainingMl: 700, doseMl: 15, color: '#8E6BFF' }
    ], { allKeys: true });
    await db.tasks.bulkAdd([
      { key: 'rin', title: 'Rinçage de la tête de groupe', where: 'Bambino Plus · après chaque jour d’usage', everyDays: 1, lastDoneAt: now - 2 * DAY },
      { key: 'pf', title: 'Porte-filtre et paniers', where: 'Bambino Plus · chaque semaine', everyDays: 7, lastDoneAt: now - 5 * DAY },
      { key: 'det', title: 'Détartrage', where: 'Bambino Plus · tous les 2 à 3 mois', everyDays: 75, lastDoneAt: now - 63 * DAY },
      { key: 'eau', title: 'Filtre à eau', where: 'À remplacer tous les 3 mois', everyDays: 90, lastDoneAt: now - 62 * DAY },
      { key: 'meu', title: 'Nettoyage des meules', where: 'Timemore · chaque mois', everyDays: 30, lastDoneAt: now - 33 * DAY }
    ]);

    const r = rng(7);
    const entries: Entry[] = [];
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    for (let d = days; d >= 0; d--) {
      const day = new Date(start.getTime() - d * DAY);
      const wd = (day.getDay() + 6) % 7;
      const n = wd >= 5 ? (r() < 0.7 ? 2 : 1) : r() < 0.25 ? 1 : r() < 0.7 ? 2 : 3;
      for (let k = 0; k < n; k++) {
        const hour = k === 0 ? 8 : k === 1 ? 14 : 17;
        const at = day.getTime() + (hour * 60 + Math.floor(r() * 50)) * 60000;
        if (at > now) continue;
        const out = k > 0 && r() < 0.32;
        const roll = r();
        const cat = out ? (roll < 0.35 ? 'latte' : roll < 0.7 ? 'espresso' : 'filtre') : roll < 0.7 ? 'latte' : roll < 0.9 ? 'espresso' : 'filtre';
        const iced = cat === 'latte' && r() < 0.22;
        const bean = beanIds[Math.floor(r() * 2)];
        const syrup = cat === 'latte' && r() < 0.6 ? syrupIds[Math.floor(r() * 3)] : undefined;
        entries.push({
          at, where: out ? 'out' : 'home', cat, iced,
          drink: cat === 'latte' ? (iced ? 'Latte glacé' : 'Latte') + (syrup ? ' vanille' : '') : cat === 'espresso' ? 'Espresso' : 'Filtre V60',
          place: out ? (r() < 0.5 ? 'Café Yeonhui' : 'Torréfacteur Mangwon') : undefined,
          beanId: out ? undefined : bean, doseG: out ? undefined : cat === 'filtre' ? 15 : 18,
          yieldG: out || cat === 'filtre' ? undefined : Math.round((35 + r() * 4) * 10) / 10,
          timeS: out || cat === 'filtre' ? undefined : 26 + Math.floor(r() * 6), grind: out ? undefined : 9,
          milkType: cat === 'latte' ? 'Entier' : undefined, milkAuto: cat === 'latte' ? true : undefined,
          syrupId: syrup, syrupMl: syrup ? 15 : undefined, rating: 3 + Math.floor(r() * 3)
        });
      }
    }
    await db.entries.bulkAdd(entries);
    await db.settings.put({ ...defaultSettings, firstRun: false });
  });
}

/** Carnet vide. Efface aussi la table kv (matériel, identités, fêtes perso) : un reset est un vrai reset. */
export async function resetEmpty(db: MogeumDB) {
  await db.transaction('rw', [db.entries, db.beans, db.syrups, db.tasks, db.settings, db.kv], async () => {
    await Promise.all([db.entries.clear(), db.beans.clear(), db.syrups.clear(), db.tasks.clear(), db.kv.clear()]);
    await db.settings.put({ ...defaultSettings, firstRun: false });
  });
}
