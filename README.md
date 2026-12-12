<div align="center">

# MOGEUM (모금)

**Le carnet du home barista.** Prépare, note et partage tes cafés, à la maison comme dehors.

[![Déploiement](https://github.com/mogeumcafe/mogeum/actions/workflows/pages.yml/badge.svg)](https://github.com/mogeumcafe/mogeum/actions/workflows/pages.yml)
![PWA](https://img.shields.io/badge/PWA-installable-5A0FC8)
![Hors ligne](https://img.shields.io/badge/hors%20ligne-oui-1FBF9B)
![Données](https://img.shields.io/badge/donn%C3%A9es-sur%20l'appareil-FF6A3D)

_모금 : « une gorgée »._ Une app iPhone soignée, colorée et vivante. Aucun compte, aucun serveur, aucun pistage.

[Ouvrir l'app](https://mogeumcafe.github.io/mogeum/) · [Installer](#installation) · [Raccourcis iPhone](#raccourcis-iphone-mini-widgets) · [Données et vie privée](#données-et-vie-privée) · [Développement](#développement)

</div>

---

## Sommaire

1. [Aperçu](#aperçu)
2. [Installation](#installation)
3. [Premier café en 5 minutes](#premier-café-en-5-minutes)
4. [Utilisation au quotidien](#utilisation-au-quotidien)
5. [Raccourcis iPhone (mini-widgets)](#raccourcis-iphone-mini-widgets)
6. [Données et vie privée](#données-et-vie-privée)
7. [Fonctions expérimentales](#fonctions-expérimentales)
8. [Limites connues](#limites-connues)
9. [Dépannage](#dépannage)
10. [Développement](#développement)
11. [Architecture](#architecture)
12. [Crédits](#crédits)

## Aperçu

MOGEUM remplace le carnet papier et la feuille de calcul du café maison. Le café reste l'élément central ; autour de lui :
chai, thé, matcha, ube, bubble tea et pâtisseries.

| | Maison | Dehors |
| --- | --- | --- |
| **But** | « Qu'est-ce que je me fais ? » | « Noter vite » |
| **Outils** | Préparer (Guidé ou Expert), recettes selon ton matériel, guides animés (latte art, pour over), minuteurs, **Servir vite** pour un invité | Noter en quelques touches, visites à plusieurs éléments (boisson + pâtisserie), adresses préférées et carte, comparer un paquet en boutique |

Un interrupteur **Maison / Dehors** sur l'accueil bascule entre les deux, et **change les onglets** : Maison = Accueil, Recettes, Carnet, Tendances (bouton carré : **Assistant**) ; Dehors = Accueil, Adresses, Carnet, Tendances (bouton carré : **Noter**). L'**Assistant** a trois portes : *Juste noter*, *M'accompagner* (chrono total et voies en parallèle : moudre, shot, lait…) et *Mode libre* (voies à ta façon, enregistrables comme recette). Les suggestions du moment restent des suggestions. Pendant une préparation (mains occupées) :
plein écran, un seul gros bouton, écran maintenu allumé pendant les chronos de versement et les guides ; **son + flash** à chaque étape du pour over et à la fin des chronos d'étape de « Mes recettes ».

**Lemur-nim**, un maki coiffé d'un gat coréen, t'accompagne : coach du geste, humeurs d'entretien, garde-robe par pays.

**Le mode compagnon est toujours optionnel** : une boisson se note directement (Préparer, boisson libre, Servir vite, Noter vite, « Juste enregistrer » sur V60 Hoffmann, 4:6 et cold brew, « Enregistrer sans suivre » sur « Mes recettes » et le thé). Le stock est décompté dans tous les cas.

Principes : le café d'abord, **pas d'insight sans données suffisantes**, aucune conclusion avec deux essais, un seul
paramètre à changer à la fois, ni scores ni séries à entretenir.

## Installation

### iPhone (recommandé)

1. Ouvre **<https://mogeumcafe.github.io/mogeum/>** dans **Safari** (pas dans un autre navigateur).
2. Touche **Partager** (le carré avec la flèche), puis **Sur l'écran d'accueil**, puis **Ajouter**.
3. Ouvre l'app depuis son icône. Après la première visite avec réseau, elle **fonctionne sans réseau**.

Chaque personne a son propre carnet, local à son téléphone : pour partager l'app, envoie simplement le lien.

### Autres appareils

Chrome, Edge et Safari desktop ouvrent le même lien et proposent « Installer l'application ». L'expérience est pensée
pour un iPhone ; certaines fonctions (écran maintenu allumé, lecteur « En lecture ») dépendent du navigateur.

### Mettre à jour

L'app se met à jour toute seule. Si une ancienne version reste affichée : ferme complètement l'app (balaye-la dans le
sélecteur d'apps) et rouvre-la avec du réseau.

## Premier café en 5 minutes

1. **Matériel.** Réglages (icône en haut à droite de l'accueil) › **Matériel, réglages, lait et entretien** : coche tes outils,
   choisis ton moulin et ton panier. Les valeurs de mouture sont des **points de départ génériques**, pas propres à un
   modèle : règle-les à ton goût. Un « clic » est un cran de réglage de ton moulin (plus petit = plus fin).
2. **Sachet.** Réglages › **Sachets, thés et sirops** › **Cafés** › **+ Ajouter**, puis ouvre la fiche : nom, torréfacteur, prix et poids (le mode **Expert** de la fiche débloque tous les champs, dont la date de torréfaction).
3. **Préparer.** Touche **Préparer** (bouton à droite de la barre du bas). **Guidé** applique les réglages de ton matériel (panier, mouture) sans rien afficher à régler ;
   **Expert** laisse tout régler (dose, sortie, mouture, lait) et ajoute le **Chrono** d'extraction.
4. **Enregistrer.** Le carnet, le stock et la semaine se mettent à jour d'un seul geste.
5. **Bilan.** Carnet › ta boisson : note-la, choisis le ressenti (acide, amer, équilibré…). L'app propose **un seul
   paramètre à changer** pour le prochain essai.

Tu as déjà un fichier de départ ? Voir [Démarrer avec ton fichier perso](#démarrer-avec-ton-fichier-perso).

## Utilisation au quotidien

| Je veux… | Je fais… |
| --- | --- |
| Préparer un café | **Préparer** ; en mode Expert, **Chrono** pour l'extraction |
| Servir un invité vite | Accueil Maison › **Servir vite** › **Invité** › touche la boisson (6 s pour annuler) |
| Servir pour moi vite | Même chose avec **Pour moi** : compte dans tes stats. Le choix est mémorisé |
| Noter un café dehors | Accueil › **Dehors** › **Noter vite** ; **+ Autre élément** ajoute une deuxième boisson à la même visite ; pour une pâtisserie, utilise **Avec une pâtisserie** dans la feuille |
| Suivre un pour over | Carnet › Recettes › **V60 Hoffmann** ou **4:6** : mouture et température visibles avant de démarrer, puis versements, anneau d'eau et chrono continu |
| Apprendre un motif | Préparer une boisson au lait › **Motif de latte art** › **Guide animé du motif** |
| Créer ma recette | Carnet › Recettes › **Créer ma recette** : étapes libres, « en même temps que la précédente », chrono optionnel par étape |
| Voir mon mois | Accueil › **Ton mois** (ou Réglages › Ton mois) : le Wrapped, présenté par Lemur-nim, avec tes vrais chiffres (boissons, boisson et adresse du mois, grains, coût, notes) ; **Copier le résumé** |
| Lancer un cold brew | Carnet › Recettes › Cold brew › **Lancer 12, 14 ou 16 h** (le temps restant s'affiche sur l'accueil ; **Enregistrer** quand il est prêt) |
| Comparer un paquet en boutique | Réglages › **Sachets, thés et sirops** › Cafés › **Comparer un paquet** : photo lue **sur l'appareil**, ou saisie à la main ; prix au kg et à la dose de 18 g |
| Retrouver mes meilleures adresses | Carnet › **Classement** (adresses regroupées, sachets, archives) |
| Archiver un sachet | Réglages › Sachets, thés et sirops › la fiche du sachet › **Archiver** (un sachet vide va aux archives) |
| Corriger une boisson | Carnet › la boisson › **Modifier** : le stock est rectifié automatiquement |
| Ajouter une adresse depuis Plans | [Raccourci de partage](#ajouter-une-adresse-depuis-plans-ou-maps) ou Adresses › **Coller un lien Plans ou Google Maps** |
| Partager une photo | Carnet › la boisson › **Partager** › Studio (portrait, carré, story, cadrage de la photo) |
| Changer Lemur-nim | Réglages › **Garde-robe de Lemur-nim** (thèmes par pays, accessoires) |

Le **Classement** lisse les moyennes (adresses et sachets) : un lieu noté une seule fois ne passe pas devant un lieu noté quarante fois.
Les boissons servies à un **invité** décomptent le stock mais n'entrent ni dans tes stats ni dans tes classements.

## Raccourcis iPhone (mini-widgets)

Une PWA ne peut pas fournir de widget d'écran d'accueil, mais l'app **Raccourcis** d'Apple peut **ouvrir directement une
action** de MOGEUM. Cela fonctionne **sans réseau** : le raccourci ouvre l'app déjà installée.

> Les intitulés exacts de l'app Raccourcis varient selon la version d'iOS. Ce tuto n'a pas été validé sur tous les appareils.
> Le même tuto, avec des boutons « Copier le lien », est dans l'app : **Réglages › Raccourcis iPhone**.

### Liens disponibles

Remplace `https://mogeumcafe.github.io/mogeum/` par l'adresse de ton installation si tu héberges l'app toi-même.

| Action | Lien |
| --- | --- |
| Noter vite dehors | `https://mogeumcafe.github.io/mogeum/#noter` |
| …lieu et prix préremplis | `…/#noter?lieu=Tanat%20Victoria&prix=4,5&patisserie=Cookie` |
| Préparer | `…/#preparer` |
| Comparer / enregistrer un paquet | `…/#sachet?nom=Kenya%20AA&prix=15&poids=250` |
| Minuteur cold brew 14 h | `…/#minuteur?nom=Cold%20brew&h=14` (durée entre 0 et 48 h) |
| Ajouter une adresse préférée | `…/#adresse?nom=Joon&ville=Paris&lat=48.865&lng=2.349` (`ville`, `lat`, `lng` facultatifs) |
| Entretien | `…/#entretien` |

Les espaces s'écrivent `%20`. Les positions sont arrondies à 100 m.

### Créer un raccourci d'écran d'accueil (exemple : « Noter un café »)

1. Ouvre l'app **Raccourcis** › **+** (nouveau raccourci).
2. **Ajouter une action** › cherche **Ouvrir des URL** › touche-la.
3. Dans le champ URL, colle `https://mogeumcafe.github.io/mogeum/#noter`.
4. Touche le nom du raccourci en haut › **Renommer** › « Noter un café » › choisis une couleur et un glyphe.
5. Touche **ⓘ** (détails) › **Ajouter à l'écran d'accueil** › **Ajouter**.

Tu peux aussi le lancer par :
- **Bouton Action** : Réglages iPhone › Bouton Action › **Raccourci** › ton raccourci (iPhone qui en a un) ;
- **Toucher le dos** : Réglages › Accessibilité › Toucher › **Toucher le dos** › ton raccourci ;
- **Siri** : « Dis Siri, Noter un café » (le nom du raccourci) ;
- **Centre de contrôle** (iOS 18 et plus) : ajoute un contrôle Raccourci.

### Raccourci qui demande le lieu et le prix

1. Dans le raccourci, **avant** « Ouvrir des URL », ajoute **Demander une entrée** (type Texte, question « Quel lieu ? »),
   puis une seconde (type Nombre, « Quel prix ? »).
2. Ajoute une action d'**encodage d'URL** sur la réponse « lieu » (pour que les espaces soient acceptés).
3. Dans l'URL, écris `…/#noter?lieu=` puis insère la variable du lieu encodé, puis `&prix=` et la variable du prix.
4. Siri te pose les questions ; l'app s'ouvre déjà remplie.

### Ajouter une adresse depuis Plans ou Maps

1. Crée un raccourci, touche **ⓘ** et active **Afficher dans la feuille de partage**. Dans les types acceptés, garde
   ceux liés aux lieux, aux adresses et aux URL.
2. Ajoute **Obtenir les détails de l'emplacement** (nom, ville, latitude, longitude).
3. Ajoute **Ouvrir des URL** avec `…/#adresse?nom=`, le nom, `&ville=`, la ville, `&lat=`, la latitude, `&lng=`, la longitude.
4. Dans **Plans**, ouvre un lieu › **Partager** › fais défiler la liste d'actions › touche ton raccourci.
   « Modifier les actions » permet de l'épingler en favori.

Le lieu rejoint tes **adresses préférées** avec sa position. Si le raccourci n'apparaît pas dans la feuille de partage, vérifie
les types acceptés à l'étape 1.

**Plan B sans raccourci :** dans Plans ou Google Maps, **Partager › Copier**, puis dans MOGEUM : Adresses ›
**Coller un lien Plans ou Google Maps**. Les liens courts (`maps.app.goo.gl`) ne se lisent pas hors ligne.

### Ce qu'un raccourci ne peut pas faire

Il peut **ouvrir** l'app et lui passer des valeurs, mais **pas lire** ses données (stock, carnet) : elles vivent dans un
espace cloisonné de l'iPhone. Un widget qui affiche tes chiffres demanderait une app native.

## Données et vie privée

- Tout est dans **IndexedDB**, sur ton iPhone. Pas de compte, pas de serveur, pas de statistiques d'usage.
- **Rien n'est envoyé par défaut.** Les seules exceptions, toutes à ta demande :

| Fonction | Ce qui sort de l'appareil | Par défaut |
| --- | --- | --- |
| Météo réelle (Open-Meteo) | Ta position arrondie à ~500 m (0,005°) et ton adresse IP, à l'activation, au lancement, au retour au premier plan et toutes les 30 min si la météo a plus de 45 min. Si la permission de position n'est plus accordée, la dernière position arrondie, gardée sur l'appareil, est réutilisée | Désactivée |
| Fond de carte en ligne (Adresses) | Les tuiles de la zone affichée, demandées à `tile.openstreetmap.org` (donc ton adresse IP) | **Désactivé** |
| Recherche d'adresse (Adresses, **facultative**) | Le texte que tu valides, envoyé à `nominatim.openstreetmap.org` (jamais pendant la frappe, au plus 1 requête/s, sans autre donnée). Un navigateur ne peut pas fixer l'User-Agent : le serveur identifie l'app par le Referer (l'origine GitHub Pages). Jamais activée par un fichier de sauvegarde | **Désactivée** |
| Thèmes de Lemur-nim selon le lieu | **Rien** : réutilise la dernière position et météo déjà mémorisées | Activé (« Costumes automatiques ») |
| « Ouvrir dans Plans » | Rien, tant que tu ne touches pas le lien | : |
| Scan de paquet (OCR) | **Rien** : la lecture se fait sur l'appareil | : |

- Le **scan de paquet** charge son lecteur (≈ 5 Mo) depuis l'app au premier scan, puis le garde. Il faut donc scanner une première
  fois avec du réseau.
- Les liens directs (`#noter`, `#adresse`…) ne modifient que ton carnet local ; ouvre-les seulement si tu fais confiance à
  leur source.

### Sauvegarde

iOS peut vider le stockage d'une app peu utilisée. **Exporte régulièrement** : Réglages › **Exporter** (fichier JSON avec
photos), puis range-le dans **Fichiers / iCloud**. **Importer** restaure le carnet complet ; un fichier sans aucune boisson (comme `perso/mogeum-perso.json`) s'ajoute **sans rien effacer** (stock, réglages, adresses, recettes,
garde-robe…).

### Démarrer avec ton fichier perso

`perso/mogeum-perso.json` est une sauvegarde de départ : carnet vide, ton matériel, tes entretiens et tes adresses préférées.

1. Réglages › **Importer** (le bouton de la section Sauvegarde, pas « Importer des données ») › choisis ce fichier.
2. Une fois importé, **le bouton « Données de démo » disparaît** : il ne reste que **Exporter**, **Importer** et **Carnet vide**
   (reset). Pour repartir à neuf : Carnet vide, puis Importer ton fichier perso.

Pour le régénérer après avoir modifié `scripts/make-perso.mjs` : `node scripts/make-perso.mjs`. Ce fichier est suivi dans le
dépôt public : n'y mets rien que tu ne veuilles pas rendre public.

## Langue : français et anglais

Réglages › **Langue** › **English**. L'interface se traduit à l'affichage à partir d'un dictionnaire (`src/i18n/en.json`, ≈ 720 textes) et les dates suivent la langue. Le retour au français est immédiat.

**C'est une traduction partielle** : les écrans, boutons, recettes, matériel et fêtes sont traduits ; en revanche les phrases construites à partir de nombres, certains paragraphes du tuto Raccourcis et **tout ce que tu as saisi** (noms de boissons, d'adresses, de recettes perso, notes) restent tels quels. Un texte absent du dictionnaire reste en français : jamais de clé brute. Pour compléter, ajoute la paire « texte français exact » → « traduction » dans `src/i18n/en.json`.

## Fonctions expérimentales

Réglages › **Expérimental** (désactivées par défaut) :

- **Pilule d'état** en haut de l'écran : minuteur en cours ou prêt, tant que l'app est ouverte.
- **Queue de Lemur-nim** : elle passe de temps en temps à l'accueil.
- **Chrono sur l'écran verrouillé** : pendant un chrono, le temps s'affiche dans le lecteur « En lecture » (écran verrouillé,
  parfois l'îlot). Un son silencieux tourne : il **remplace ta musique** le temps du chrono. À tester sur ton iPhone.

## Limites connues

Elles viennent de la plateforme (PWA sur iOS), pas d'un oubli :

- Pas de **notification quand l'app est fermée** (il faudrait un serveur) : un minuteur de 14 h ne sonne pas, il affiche le
  temps restant à l'ouverture.
- Pas de **widget** qui affiche tes données, pas d'**îlot dynamique** ni de Live Activity (réservés aux apps natives).
- Pas de **vibration** : iOS ne l'expose pas aux PWA. Le signal est un son et un flash.
- Les points de départ de mouture, de dose et de température sont **indicatifs**, jamais une vérité.
- Les chiffres des recettes (V60 Hoffmann, 4:6 de Tetsu Kasuya) sont repris de leurs auteurs ; vérifie-les avant de t'y fier.

## Dépannage

| Problème | Piste |
| --- | --- |
| Ancienne version affichée | Ferme l'app complètement, rouvre-la avec du réseau |
| Le scan de paquet échoue | Premier scan : il faut du réseau pour télécharger le lecteur. Sinon, saisis à la main |
| Mon raccourci n'apparaît pas dans Partager | Active « Afficher dans la feuille de partage » et les types liés aux lieux, adresses et URL |
| Le chrono s'arrête quand l'écran se verrouille | L'écran reste allumé pendant les chronos ; hors chrono, iOS suspend l'app |
| J'ai perdu mes données | Réglages › Importer (section Sauvegarde) ta dernière sauvegarde |
| Boutons de démo introuvables | Normal après un import ou un « Carnet vide » : mode perso |

## Développement

Pile : **Vite**, **TypeScript**, **Preact** et signals, **Dexie** (IndexedDB), `vite-plugin-pwa`, **Vitest**, **Playwright WebKit**.

```bash
npm install
npm run dev          # développement
npm test             # tests unitaires (Vitest)
npm run build        # copie le moteur OCR, vérifie les types, construit l'app et le service worker
npm run test:e2e     # parcours iPhone (Playwright WebKit) ; une fois : npx playwright install webkit chromium
```

Paramètres d'URL pour la démo et les tests : `?demo=1` (données de démo), `?empty=1` (carnet vide), `?ctx=halloween`
(forcer un contexte), `?theme=dark`, `?rm=1` (mouvements réduits).

**Déploiement.** Chaque push sur `main` lance `.github/workflows/pages.yml` : tests, build avec `VITE_BASE=/mogeum/`, puis
publication sur GitHub Pages. L'app est un site statique ; l'adresse, le service worker et le manifeste sont relatifs au
sous-chemin `/mogeum/`.

**Moteur OCR.** `tesseract.js` et ses données françaises sont copiés dans `public/ocr` au build (`scripts/copy-ocr.mjs`, dossier
ignoré par git), exclus du précache et mis en cache au premier scan.

## Architecture

```
src/
  domain/      logique pure et testée : stats, stock, ranking, advice, deeplink, maplink, tiles, wardrobe…
  data/        catalogues : matériel, recettes, versements (pourover), tutoriels, fêtes
  db/          Dexie : schéma, opérations transactionnelles (stock), sauvegarde, magasin clé/valeur
  features/    écrans : today, journal, trends, places, stock, gear, shortcuts, lemur, studio, tea…
  components/  composants partagés : Lemur, anneaux, contrôles, animations de geste
  services/    météo, lecteur « En lecture », options expérimentales
tests/unit/    Vitest (domaine et données)
tests/e2e/     Playwright WebKit (parcours iPhone)
CLAUDE.md      spécification produit et direction artistique
design/        mockup de référence (lecture seule)
perso/         sauvegarde de départ importable
```

La spécification (couleurs, typographie, mascotte, règles de données) est dans [`CLAUDE.md`](CLAUDE.md). Tout écart
retenu à l'implémentation y est reporté (§8).

## Crédits

- Recettes : **James Hoffmann** (« The Ultimate V60 Technique »), **Tetsu Kasuya** (méthode 4:6).
- Cartes : © les contributeurs d'[OpenStreetMap](https://www.openstreetmap.org/copyright), seulement si le fond en ligne est activé.
- OCR : [tesseract.js](https://github.com/naptha/tesseract.js) (Apache-2.0) et données de langue Tesseract.
- Polices : Jua et Inter (via Fontsource), Noto Sans KR.

Projet personnel : aucune licence n'est définie à ce jour.
