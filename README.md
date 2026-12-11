# MOGEUM (모금)

PWA personnelle de suivi et de préparation du café. Spécification et direction artistique : [`CLAUDE.md`](CLAUDE.md). Mockup de référence : `design/mockup/`.

```bash
npm install
npm run dev          # développement
npm test             # tests unitaires (Vitest)
npm run build        # build de production + service worker
npm run test:e2e     # parcours iPhone (Playwright WebKit) — npx playwright install webkit chromium
```

Paramètres d'URL utiles à la démo et aux tests : `?demo=1` (données de démo), `?empty=1` (carnet vide), `?ctx=halloween` (forcer un contexte), `?theme=dark`, `?rm=1` (mouvements réduits).

Déploiement GitHub Pages : `VITE_BASE=/nom-du-depot/ npm run build` (le workflow `.github/workflows/pages.yml` le fait).

## Utilisation sur iPhone

1. Ouvrir https://mogeumcafe.github.io/mogeum/ dans Safari, puis Partager → « Sur l'écran d'accueil ».
2. Après la première visite, l'app fonctionne hors ligne ; les données restent sur l'appareil (IndexedDB).
3. iOS peut vider le stockage d'une app peu utilisée : **exporter régulièrement le carnet** (Réglages → Sauvegarde → Exporter, fichier JSON avec photos).

## Écrans

Aujourd'hui, Préparer (Guidé/Expert, chrono d'extraction), Carnet (journal et recettes), Tendances, Adresses, Sachets/Thés/Sirops, Thé (gongfu), Matériel (réglages, lait, entretien), Mes fêtes, Mes boissons, Studio de partage, Réglages.
