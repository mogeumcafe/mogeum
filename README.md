# MOGEUM (모금) — le carnet du home barista

_모금 : « une gorgée »._ Une app iPhone (PWA) pour préparer, noter et partager tes cafés, à la maison comme dehors.
Tout reste **sur ton téléphone** : pas de compte, pas de serveur, pas de pistage.

Spécification et direction artistique : [`CLAUDE.md`](CLAUDE.md). Mockup de référence : `design/mockup/`.

---

## Comment l'app est pensée

Deux modes sur l'accueil, l'interrupteur **Maison / Dehors** :

- **Maison** : « qu'est-ce que je me fais ? ». Préparer un café guidé (Guidé ou Expert), recettes selon ton matériel,
  guides animés (latte art, pour over), minuteurs, et **Servir vite** pour un invité (une touche, stock décompté,
  rien dans tes stats).
- **Dehors** : « noter vite ». Lieu, boisson, prix, pâtisserie en quelques touches ; visites à plusieurs éléments ;
  adresses préférées avec une petite carte ; comparer un paquet en boutique (prix au kg et à la dose, wishlist).

Pendant une préparation, mains occupées : plein écran, un seul gros bouton, écran maintenu allumé, signal **son + flash**.
**Lemur-nim**, le maki coiffé d'un gat, est ton compagnon : coach du geste, humeurs d'entretien, garde-robe par pays.

Principes : le café d'abord, pas d'insight sans données, aucune conclusion avec deux essais, un seul paramètre à changer
à la fois, pas de scores ni de séries à entretenir.

## Installer sur iPhone

1. Ouvre **https://mogeumcafe.github.io/mogeum/** dans **Safari** (pas dans un autre navigateur).
2. Touche **Partager** puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Ouvre l'app depuis l'icône. Après la première visite, elle **fonctionne sans réseau**.

Pour la partager à quelqu'un : il suffit de lui envoyer le lien. Chaque personne a son propre carnet, local à son téléphone.

### Démarrer avec ton matériel

- **Réglages › Importer** : le fichier `perso/mogeum-perso.json` contient un carnet vide avec ton matériel, tes entretiens
  et tes adresses préférées. Régénère-le avec `node scripts/make-perso.mjs`.
- Ou pars de zéro : coche ton matériel dans **Matériel**, ajoute un sachet dans **Stock**, puis touche **Préparer**.

## Au quotidien

| Je veux… | Je fais… |
| --- | --- |
| Préparer un café | **Préparer** (bouton en bas à droite) ; **Chrono** en mode Expert pour l'extraction |
| Servir un invité vite | Accueil Maison › **Servir vite** › Invité › touche la boisson (6 s pour annuler) |
| Noter un café dehors | Accueil › **Dehors** › **Noter vite** ; **+ Autre élément** pour une pâtisserie |
| Suivre un pour over | Carnet › Recettes › **V60 Hoffmann** ou **4:6** › plein écran, versements et chrono |
| Apprendre un motif | Préparer une boisson au lait › **Motif de latte art** › **Guide animé** |
| Créer ma recette | Carnet › Recettes › **Créer ma recette** (étapes « en même temps », chrono optionnel) |
| Lancer un cold brew | Carnet › Recettes › Cold brew › **Lancer 12, 14 ou 16 h** (visible sur l'accueil) |
| Comparer un paquet en boutique | Stock › Cafés › **Comparer un paquet** (photo lue **sur l'appareil**, ou saisie à la main) |
| Voir mes meilleures adresses | Carnet › **Classement** (adresses regroupées, sachets, archives) |
| Partager une photo | Carnet › une boisson › **Partager** › Studio (portrait, carré, story, cadrage) |

## Raccourcis iPhone (mini-widgets)

Une PWA ne peut pas faire de widget d'écran d'accueil, mais l'app **Raccourcis** d'Apple peut ouvrir directement une action :

| Lien | Effet |
| --- | --- |
| `#noter?lieu=Tanat%20Victoria&prix=4,5` | Noter vite dehors, lieu et prix préremplis |
| `#preparer` | Ouvre Préparer |
| `#sachet?nom=Kenya%20AA&prix=15&poids=250` | Comparer / enregistrer un paquet |
| `#minuteur?nom=Cold%20brew&h=14` | Lance un minuteur de 14 h |
| `#adresse?nom=Joon&ville=Paris&lat=48.865&lng=2.349` | Ajoute une adresse préférée avec sa position |

Le tuto pas à pas (dont « Partager une adresse depuis Plans ou Maps ») est dans l'app : **Réglages › Raccourcis iPhone**.
Un raccourci peut **ouvrir** l'app, pas lire ses données.

## Tes données

- Elles sont dans **IndexedDB**, sur l'iPhone. iOS peut vider le stockage d'une app peu utilisée : **exporte
  régulièrement** (Réglages › Sauvegarde › Exporter ; fichier JSON, avec photos). Range-le dans **Fichiers / iCloud**.
- **Rien n'est envoyé** par défaut. Seules exceptions, toutes à ta demande :
  - météo réelle (position arrondie à ~10 km, une fois) ;
  - fond de carte en ligne OpenStreetMap, **désactivé par défaut** (Adresses) : la zone affichée est alors demandée à un
    serveur de tuiles ;
  - ouvrir une adresse dans Plans (un lien, rien n'est envoyé tant que tu ne le touches pas).
- Le **scan de paquet (OCR)** tourne sur l'appareil : la photo n'est jamais envoyée. Le lecteur (≈ 5 Mo) est téléchargé
  au premier scan puis gardé.

## Expérimental (Réglages, désactivé par défaut)

- **Pilule d'état** en haut de l'écran : minuteur en cours ou prêt, tant que l'app est ouverte.
- **Queue de Lemur-nim** : elle passe de temps en temps à l'accueil.
- **Chrono sur l'écran verrouillé** : pendant un chrono, le temps s'affiche dans le lecteur « En lecture ». Un son
  silencieux tourne : il remplace ta musique le temps du chrono. À tester sur ton iPhone.

Limites de la plateforme : pas de notification quand l'app est fermée (il faudrait un serveur), pas de widget qui
affiche tes données ni d'îlot dynamique (réservés aux apps natives), pas de vibration.

## Développement

```bash
npm install
npm run dev          # développement
npm test             # tests unitaires (Vitest)
npm run build        # copie le moteur OCR, vérifie les types, construit l'app + le service worker
npm run test:e2e     # parcours iPhone (Playwright WebKit) — npx playwright install webkit chromium
```

Paramètres d'URL pour la démo et les tests : `?demo=1` (données de démo), `?empty=1` (carnet vide),
`?ctx=halloween` (forcer un contexte), `?theme=dark`, `?rm=1` (mouvements réduits).

**Déploiement** : chaque push sur `main` déclenche `.github/workflows/pages.yml` (tests, build avec
`VITE_BASE=/mogeum/`, publication sur GitHub Pages). L'app est un site statique : aucun serveur à gérer.

**Pile** : Vite, TypeScript, Preact et signals, Dexie (IndexedDB), vite-plugin-pwa, Vitest, Playwright WebKit.
Le moteur OCR (tesseract.js) est copié dans `public/ocr` au build (`scripts/copy-ocr.mjs`), hors précache, et mis en cache
au premier scan.

## Écrans

Aujourd'hui (Maison / Dehors), Préparer (Guidé / Expert, chrono), Carnet (Journal, Recettes, Classement), Tendances
(dont le coût des grains), Adresses (préférées, carte), Stock (cafés, thés, sirops, archives, comparer un paquet),
Thé (gongfu), Matériel (réglages par moulin, outils hors catalogue, lait, entretien), Mes fêtes, Mes boissons,
Garde-robe de Lemur-nim, Studio de partage, Raccourcis, Réglages.
