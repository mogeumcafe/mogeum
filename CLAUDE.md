# MOGEUM (모금) — carnet café personnel

_모금 (mogeum) : « une gorgée »._ PWA personnelle de suivi, de préparation et de partage du café (et,
autour du café, du chai, du thé, du matcha, de l'ube, du bubble tea et des pâtisseries), pensée comme une
app iPhone conçue avec soin, colorée et vivante. **Le café reste l'élément central.**

---

## 0. Comment travailler sur ce dépôt

- **Maquette d'abord, code ensuite.** Le mockup de référence est l'artifact « MOGEUM — Direction
  artistique & mockup de base » (planches : marque, Lemur-nim, boissons et contextes, puis les écrans
  iPhone). **Attendre ma validation avant de modifier le dépôt.**
- Le mockup précise ce fichier ; tout écart retenu à l'implémentation est reporté ici (§8).
- La qualité visuelle fait partie du produit dès le premier lot, jamais « à la fin ».
- Éviter l'effet « slop » : peu de cartes empilées, un sujet fort par écran, des animations qui racontent
  quelque chose. Le skill `unslopui` n'était pas disponible dans cet environnement ; à brancher s'il l'est.

## 1. Vision produit

Une PWA qui donne l'impression d'une app iPhone soignée : direction artistique cohérente, dashboards
visuels (cercles et courbes de tendance), profondeur, transitions et commandes inspirées de Liquid Glass.
Repères (sans copier leurs écrans) : hiérarchie des données de **Santé**, contexte de **Météo**, place des
images dans **Photos**, et côté café la personnalisation d'une app comme **Homebarista** (ultra
personnalisable, mais guidée pour un débutant comme pour un confirmé).
La PWA **ne prétend pas** utiliser le Liquid Glass natif d'iOS : c'est une interprétation web convaincante,
pas un simple `backdrop-filter` sur toutes les cartes.

## 2. Direction artistique

### 2.1 Ambiance

Colorée et vivante façon Santé/Météo, avec une touche coréenne (hangul, humour, gat). Socle neutre très
propre, **une couleur par boisson**, **fonds vivants** qui suivent le contexte, du verre qui flotte dessus.
Pas de tons terreux « café marron ».

### 2.2 Couleur (tokens)

| Token                                      | Clair                                                 | Sombre                                                |
| ------------------------------------------ | ----------------------------------------------------- | ----------------------------------------------------- |
| fond / carte / secondaire                  | `#F4F3F8` / `#FFFFFF` / `#ECEAF3`                     | `#111113` / `#1B1B1F` / `#27272C`                     |
| trait                                      | `#DAD7E4`                                             | `#38383E`                                             |
| texte / secondaire                         | `#1C1A24` / `#6A667A`                                 | `#F5F5F7` / `#A3A3AD`                                 |
| encre (bouton principal) / texte du bouton | `#1C1A24` / `#FFFFFF`                                 | `#F5F5F7` / `#111113`                                 |
| accent (liseré, icône)                     | `#FF6A3D`                                             | `#FF8A5C`                                             |
| latte pêche                                | `#FF8A5C`                                             | `#F0723C`                                             |
| espresso cerise                            | `#E8456B`                                             | `#D63A74`                                             |
| filtre menthe                              | `#1FBF9B`                                             | `#1DB794`                                             |
| glacé ciel                                 | `#3D9BFF`                                             | `#3A8CEB`                                             |
| thé et chai lilas                          | `#8E6BFF`                                             | `#A98BFF`                                             |
| chiffres colorés (texte)                   | latte `#AD4410`, espresso `#C42A55`, filtre `#08735A` | latte `#FF9A6A`, espresso `#FF7C9C`, filtre `#3DD9B3` |

- Thème sombre : **graphite neutre**, sans teinte violette, verre moins lumineux, fonds de contexte
  désaturés.
- Couleurs de boisson validées (daltonisme, séparation) avec le validateur du skill `dataviz` ; en clair le
  contraste des aplats est < 3:1 : **toujours un libellé visible**. Le texte coloré n'utilise que les
  teintes « chiffres colorés ».
- Fonds vivants : dégradés doux par contexte, animés lentement.

### 2.3 Typographie

**Jua** (display coréen rond, graisse 400 uniquement) pour titres, noms de boisson et grands chiffres ;
**Inter + Noto Sans KR** pour le texte et les boutons (SF Pro/Pretendard possibles en production).

### 2.4 Logo

Le hangul **모금** en trait épais arrondi, **une tasse dessous** (café pêche, vapeur qui monte vers les
syllabes), « MOGEUM » en capitales espacées. **Icône d'app : fond blanc ou fond noir**, avec 모금 et la
tasse de café en dessous ; version minimale **ㅁ = tasse** (favicon, notifications). **Le logo reste
visible en haut à gauche de chaque écran.** Lemur-nim n'apparaît jamais dans le logo.

### 2.5 Boutons et commandes

- **Squircle** (coins continus, rayon 16 à 20 px), pas de pilule. Icônes seules en squircle aussi.
- **Principal** : encre (anthracite en clair, blanc en sombre), liseré de 3 px en bas et icône dans la
  couleur d'accent. **Secondaire** : surface grise, mêmes coins. Pas de reflet sur les boutons.
- Texte **Inter 600, 15 px**, casse normale.
- Contrôles segmentés, puces et interrupteurs en rectangles arrondis ; la puce active est en encre.
- Le verre (barre d'onglets, sélecteur de période, tags de partage) garde son rendu translucide.

### 2.6 Mascotte : Lemur-nim

Un maki (lémurien à queue annelée) coiffé d'un gat coréen. _님 (-nim)_ est le suffixe de respect : il se
prend au sérieux et fait des bêtises. Très rond, grands yeux ambrés brillants, joues roses.

- **Partout mais sobre** : petit et discret hors accueil (jamais plus de 64 px). Réglage de présence :
  Sobre (défaut), Normal, Farceur.
- **Garde-robe** : pluie (parapluie), vacances d'été (chapeau, lunettes), Noël (bonnet rouge), Halloween
  (sorcier, citrouille), Pâques (lapin, œuf), Aïd et Ramadan (croissant, lanterne, sobre), hiver (bonnet,
  écharpe), printemps (fleurs), Saint-Valentin (cœurs), Black Friday (panneau), vacances scolaires
  (casquette, sac à dos), anniversaires (chapeau de fête, gâteau).
- **Entretien** : joyeux si fait, tranquille si dans les temps, inquiet si bientôt dû, **en colère si en
  retard** ; un seul geste (« Fait ») le rend heureux.
- **Farces** : il guette par-dessus une carte, sa queue pend du bord, il se cache dans une liste vide, il
  s'assoit sur un sachet. **Jamais** sur un graphique de données ni pendant l'extraction.

### 2.7 Contextes et suggestions

Priorité : **fête ou mode (Ramadan) > météo > saison > heure**. Chaque contexte colore le fond, anime la
météo, propose 2 ou 3 boissons (café, chai ou thé) et habille Lemur-nim.

- Saisons : printemps, été, automne, hiver. Météo : pluie, canicule, neige (si connue, sinon on passe).
- Fêtes : Halloween, Pâques, Noël, Saint-Valentin, Black Friday, vacances scolaires, Aïd. **Pas de fêtes
  coréennes.**
- **Mode Ramadan** et **Aïd** à dates modifiables (± jour). Dates mobiles calculées sur l'appareil.
- **Anniversaires perso** (ex. 21 mars, 28 mars, 6 septembre) en mode gâteau, éditables.
- Chaque fête se désactive dans les réglages. Les raisons n'affichent que des faits connus.
- **Fêtes configurables** (écran « Mes fêtes ») : ajouter ou modifier une fête avec un type de date (fixe
  chaque année, période, jour de semaine comme « dernier vendredi de novembre », date lunaire ajustable),
  un **costume** de Lemur-nim, un **fond** et 3 boissons suggérées. Un **catalogue prêt à activer** (Diwali,
  Hanoukka, Nowruz, fête des mères et des pères, Nouvel An, fête de la musique, Thanksgiving…).

### 2.8 Boissons et pâtisseries

Café d'abord : espresso, cortado, cappuccino, flat white, latte, latte glacé, moka, V60 (Hario ou Kalita),
piston, AeroPress, Chemex, cold brew. Puis chai, thé noir, thé à la menthe, matcha, ube, bubble tea.
Chaque boisson a une tuile illustrée dans la couleur de sa famille. **Pâtisseries** (croissant, cookie,
cheesecake, gâteau, donut) ajoutées au carnet à côté d'une boisson, avec prix, note et accords ; on
peut en **ajouter une directement dans Préparer** (« Avec une pâtisserie »).
**Le thé est une famille complète comme le café** : stock de thés (type, origine, fournisseur, prix,
doses), fiche, protocole Guidé/Expert, recettes. Chai, matcha, ube et bubble tea sont des recettes ou
sous-familles.
**Personnalisation d'une boisson, d'une recette ou d'une pâtisserie** : photo, icône de la bibliothèque
avec couleur (famille ou libre), ou logo importé (image/SVG, couleurs ou monochrome).

### 2.9 Verre (Liquid Glass web)

- **Où** : barre d'onglets, sélecteur de période, panneau de chrono, tags du studio, recherche de la carte.
- **Comment** : teinte translucide, reflet diagonal, liseré lumineux, bord intérieur, ombre colorée.
- **Fond chargé** : opacité plus haute. **Moins de transparence** : surface pleine + liseré.

### 2.10 Mouvement

Animations marquantes mais utiles : météo animée de l'accueil (soleil, pluie, neige, pétales, étoiles,
chauves-souris), Lemur-nim qui surgit et cligne des yeux, anneaux qui se tracent et chiffres qui montent,
fond qui dérive, onglet actif qui s'étire, panneau de préparation qui se déploie depuis le bouton, fiche
sachet qui s'ouvre depuis sa photo, confirmation à l'enregistrement, tags de partage en cascade.
**Mouvements réduits** obligatoire. **Pendant l'extraction** : décor en retrait, grands chiffres, chrono
lisible, pas de mascotte.

### 2.11 Ton éditorial

Français, constats factuels avec contexte. Aucun insight inventé quand les données manquent. Humour léger
porté par Lemur-nim.

## 3. Navigation

Logo en haut. Barre flottante en verre, **selon le mode** : Maison = **Aujourd'hui, Recettes, Carnet, Tendances** ; Dehors = **Aujourd'hui, Adresses, Carnet, Tendances** ; l'onglet actif
s'étire pour afficher son libellé. Le bouton squircle à droite est l'**Assistant** (Maison) ou **Noter** (Dehors). Changer de mode ramène à l'Accueil. Lisible à une
main, sans masquer le contenu.

## 4. Écrans

### 4.1 Aujourd'hui

- **Scène** : Lemur-nim en grand, costumé selon le contexte, sur fond vivant avec météo animée et une
  phrase de lui. Il ne se cache derrière rien.
- **Préparer d'abord** : gros bouton **Préparer** puis raccourcis (dernier latte, recettes, filtre, cold
  brew), visibles sans défiler.
- **Suggestions du moment** : cartes compactes (2 ou 3), pas centrales ; toucher ouvre Préparer.
- **Cette semaine** : anneaux concentriques colorés + grammes de grains maison ; ouvre Tendances.
- **Sachets ouverts** : anneaux de stock, grammes restants, doses estimées si la dose de référence est connue.
- **À surveiller** : rappels d'entretien (avec l'humeur de Lemur-nim), sirop bas, sachet presque vide.
- État vide soigné sans photo.

### 4.2 Préparer — Guidé ou Expert

Latte sur la Bambino Plus : lait **Auto ou Manuel**, sirop retirable **en un geste**. **Guidé** : pas à pas,
valeurs conseillées, conseils de Lemur-nim. **Expert** : dose, sortie, mouture, ratio, temps, lait au ml,
notes. Extraction en mode focus (§2.10). Recettes modifiables (café, lait, sirop, étapes).

- **Type de lait** choisi par recette (entier, demi-écrémé, avoine barista, soja, amande, coco, sans
  lactose, sans lait), avec température et texture conseillées appliquées au mode Auto/Manuel ; lait par
  défaut global.
- **Pâtisserie optionnelle** attachée à la boisson.
- **Thé** : Guidé (quantité, température, temps, conseils) ; Expert (ustensile, ratio, qualité d'eau,
  rinçage, **infusions multiples façon gongfu** avec temps réglable et chrono par infusion).

### 4.3 Carnet et recettes

- **Journal** : semaine en cercles, filtres colorés (maison/extérieur, boisson, chai/thé), entrées avec
  tuile de boisson illustrée, pâtisseries associées, détail au toucher.
- **Recettes préenregistrées** selon le matériel : café d'abord (espresso, latte, cappuccino, flat white,
  moka, V60 Hario/Kalita, piston, AeroPress, Chemex, cold brew), puis chai, matcha, thé, ube, bubble tea.
  Chaque recette affiche les outils requis (possédé ou manquant) et un accord pâtisserie ; option « Seulement
  ce que je peux faire ».

### 4.4 Tendances

Semaine, mois, année ; filtres maison/extérieur, boisson, méthode, café. Barres empilées interactives
(toucher un jour ouvre les entrées), **donut** interactif, **courbe de tendance** sur 8 semaines, vue lattes,
comparaison de shots sur un même café et moulin (valeurs réelles, pas de conclusion sur deux essais).
**Un latte = une seule boisson.**

### 4.5 Sachets, thés et sirops

Trois familles : **Cafés, Thés, Sirops**. Grille avec anneau de stock ; **la fiche s'ouvre depuis la photo**.
**Guidé** : essentiel. **Expert** : champs éditables.

- Café : torréfacteur, prix, prix au kg et par dose, variété, altitude, process, dates de torréfaction et
  d'ouverture, dose de référence.
- Thé : fournisseur, prix, prix aux 100 g et par infusion, cultivar, altitude, récolte, température, temps,
  dose.
- Sirop : marque, parfum, prix, prix par boisson, dose, DLC, sucre.
  **Photo possible** : la photo de l'utilisateur remplace l'illustration.

### 4.6 Matériel, réglages, lait et entretien

Quatre onglets.

- **Matériel** : catalogue d'outils à cocher, facile à changer. Équipement de l'utilisateur : **Sage
  Bambino Plus** (tamper de base, paniers double et simple, pressurisés et non pressurisés),
  **Timemore C5s ESP Pro** (moulin), **mokapot**, **Kalita Wave**, plus les outils de barista classiques
  (balance, pichet, thermomètre, WDT, tapis, knock box, brosse, filtres papier), le thé (théière, gaiwan,
  bouilloire, fouet matcha, infuseur) et les autres méthodes (V60 Hario, Kalita Wave, piston, AeroPress,
  Chemex, cold brew).
- **Réglages préconfigurés** à partir du modèle choisi (catalogue de modèles), modifiables : dose, sortie et
  lait Auto par panier de la Bambino Plus ; mouture par méthode en clics pour le moulin ; températures d'eau
  par type (filtre, thé vert, blanc, oolong, noir, pu-erh, matcha) ; dose et ratio par outil. Ce sont des
  **points de départ indicatifs**, à affiner ; jamais de conclusion avec deux essais.
- **Import / export JSON** d'un profil d'outil (outil, modèle, réglages, unité) pour ajouter d'autres
  appareils plus tard.
- **Lait** : lait par défaut et réglages conseillés par type (température, texture, niveau Auto).
- **Entretien** : rappels (rinçage, porte-filtre et paniers, détartrage, filtre à eau, meules, mokapot) avec
  Lemur-nim joyeux ou en colère.

### 4.7 Adresses

Carte chargée à la demande (squelette de chargement), épingles colorées, fiche du lieu (visites, prix moyen,
ton choix habituel), filtres favoris/torréfacteurs. **État** : la liste et les fiches sont livrées ; la carte
(fond de carte en ligne) reste à décider, car elle enverrait la zone affichée à un serveur de tuiles. En attendant, chaque fiche propose « Ouvrir dans Plans » (lien, rien n'est envoyé tant qu'on ne le touche pas).

### 4.8 Studio de partage

Cartes : photo seule, signature discrète ou tags verre ; formats portrait, carré, story ; fond au choix ;
**photo de l'utilisateur possible** ; **Lemur-nim** et un **petit logo MOGEUM** en option, placés dans le
coin de son choix. **Aucun logo imposé.**

### 4.9 Réglages

Niveau Guidé/Expert, thème (clair, sombre, auto), couleur d'accent, moins de transparence, mouvements
réduits, Lemur-nim (costumes, présence, fêtes à célébrer), dates à ta façon (Ramadan, Aïd, anniversaires),
matériel, unités, export du carnet.

## 5. Règles de données

- Un latte = une boisson. Doses estimées seulement si la dose de référence est connue.
- Pas d'insight sans données suffisantes. Une pâtisserie s'attache à une boisson.
- Enregistrer met à jour immédiatement : Aujourd'hui, Carnet, stock, aperçu Tendances.

## 6. Hors ligne et performance

- Le dashboard et ses indicateurs de base font partie du **cœur hors ligne** (dont les dates de fêtes).
- Charger **à la demande** : carte, studio d'export, météo, vues d'analyse coûteuses.
- Tester défilement et transitions sur iPhone avec un carnet réaliste. En cas de saccades : **mesurer la
  cause** (verre, flou, particules de météo, fond animé), simplifier l'effet en cause, sans supprimer le
  dashboard ni reporter le design.
  A verifier si ça fonctionne :
- **GitHub Pages** (dépôt public `mogeumcafe/mogeum`), hébergement gratuit en HTTPS, déploiement automatique à chaque push sur `main` (`.github/workflows/pages.yml`).
- L'app est une PWA de fichiers statiques : aucun serveur, les données restent sur l'iPhone (IndexedDB).
- Déploiement par `git push` : le workflow construit avec `VITE_BASE=/mogeum/`.
- L'app sera servie sous un **sous-chemin** (`/mogeum/`) : service worker, `manifest` (`start_url`,
  `scope`) et chemins de fichiers doivent être **relatifs**.
- À vérifier au moment de l'implémentation : la visibilité de la page (le code serait public) et la
  mise à jour du service worker (éviter une ancienne version gardée en cache).
- Un premier chargement avec réseau est nécessaire pour installer l'app sur l'écran d'accueil ; ensuite
  elle fonctionne hors ligne.

## 7. Première livraison — tranche verticale

1. Aujourd'hui avec données de démonstration réalistes et son état vide.
2. Préparer un latte sur la Bambino Plus (Guidé/Expert, lait Auto/Manuel, sirop retirable).
3. Enregistrer et voir les changements dans Aujourd'hui, Carnet, stock, aperçu Tendances.
4. Ouvrir Tendances, examiner un graphique interactif menant aux préparations réelles.

Critères visuels : même identité en clair et en sombre, une transition clé animée, mouvements réduits et
rendu moins translucide fonctionnels.

## 8. Process design et implémentation

1. Mockup de base (artifact, 15 planches) **validé** ; il sert de référence visuelle. Il n'y a pas d'étape
   Claude Design. Une copie de référence est dans `design/mockup/` (fichiers `.dc.html`, lecture seule).
2. Pile : **Vite + TypeScript + Preact**, **Dexie (IndexedDB)** + export JSON, PWA via `vite-plugin-pwa`,
   météo **Open-Meteo** (position arrondie, à la demande), hébergement **GitHub Pages**.
3. Livraison par tranches verticales ; chaque tranche est comparée au mockup, en clair et en sombre.
4. Tests : Vitest (domaine : contextes, fêtes, stats, entretien, base) et Playwright WebKit (parcours
   iPhone). Mesurer avant de simplifier un effet (§6).
5. **Écarts retenus à l'implémentation** : Adresses = liste groupée par lieu (pas encore de carte) ; identités perso
   (photo, icône, logo) stockées en data URL dans la table `kv` pour voyager dans l'export JSON ; fêtes perso et
   fêtes intégrées activables dans « Mes fêtes » ; le Studio et la météo sont chargés à la demande ; la comparaison de
   shots n'énonce aucune conclusion avant 3 essais ; Lemur-nim guette par-dessus les cartes selon le réglage de
   présence (jamais sur un graphique ni pendant l'extraction).

6. **Écarts validés (planches v2, déc. 2026)** : présence de Lemur-nim **Normal par défaut** ; farceur adouci (un clin d'œil
   par écran) ; interrupteur **Maison / Dehors** sur l'accueil (Dehors : Noter vite, découvertes récentes, lieux
   favoris) ; **Mes recettes** : étapes libres, option « en même temps que la précédente », chrono optionnel par
   étape, signal **son + flash** (pas de vibration : impossible en PWA iPhone) ; **prix de la pâtisserie** et
   pâtisserie libre à l'enregistrement ; **modifier une boisson** du carnet (stock rectifié d'un bloc) ; **coût des
   grains** dans Tendances (prix ÷ poids × dose, seulement si prix et poids connus, matière première seulement).
   Également livrés : panier du matériel lu par Préparer ; visites à plusieurs éléments (`visitId`, une visite = un
   passage) ; filtre à versements **V60 Hoffmann** et **4:6** avec source citée (plein écran, anneau d'eau, chrono
   continu, signal son + flash) ; **bilan** (ressenti, dial-in local sur un seul paramètre, prompt à copier pour une IA).
   **Adresses** : carte schématique hors ligne (épingles, sans fond de carte, rien n'envoyé) ; la position d'un lieu
   n'est lue qu'au toucher de « Placer sur la carte » et arrondie à 100 m. Brouillon de préparation repris (6 h) et
   « Mes champs » personnalisables livrés.
   **Décisions prises (déc. 2026)** : **scan OCR du paquet** intégré (local, WASM, copié dans `public/ocr` au build, hors précache,
   mis en cache au premier scan, ≈ 5 Mo ; la photo n'est jamais envoyée) ; **fond de carte en ligne** OpenStreetMap
   activable dans Adresses (désactivé par défaut ; la zone affichée est demandée au serveur de tuiles) ; **adresses
   préférées** (liste perso) ; **guides animés** de geste (latte art : cœur, rosetta, tulipe ; pour over : spirale).

7. **Principe : le mode compagnon est optionnel.** Toute préparation (pas à pas, chrono, guide animé, versements) peut aussi
   s'enregistrer directement, sans passer par le compagnon ni par une recette : boisson libre (nom et type modifiables dans
   Préparer), « Servir vite », « Noter vite », « Juste enregistrer » sur une recette à versements. Le compagnon aide ; il ne
   restreint jamais.

8. **Revue globale (déc. 2026)** : import de sauvegarde durci (clés kv en liste blanche, SVG d'accessoire revalidé, images et couleurs
   contrôlées, carte en ligne jamais activée par un fichier) ; CSP en balise meta (script inline du thème par empreinte) ;
   `?demo=1` et `?empty=1` ignorés une fois le mode perso choisi ; sachets archivés exclus des préparations ; thé jamais
   rattaché à un café ; filtre sans sortie ni mouture d'espresso ; dial-in : aqueux = ratio d'abord, acide long = sortie.
   **Écarts à la charte assumés** : pilule d'état expérimentale (squircle de 16 px, au-dessus de l'accueil seulement) ; Lemur-nim
   grand dans la garde-robe, l'import et l'écran de thème (aperçus) ; boutons « géants » en mode plein écran (88 px).
   **Mode anglais** livré en traduction partielle (dictionnaire `src/i18n/en.json`, traduction à l'affichage).
   **Livré ensuite** : enregistrement direct (thé, cold brew, « Mes recettes »), sortie pesée facultative et panier mémorisé avec le shot
   (un panier pressurisé change le conseil de mouture), Wrapped du mois, teintes de texte AA (`--lat-t` #AD4410, `--fil-t` #08735A).
   **Reste à faire** : traduction complète des phrases dynamiques ; test sur un vrai iPhone (Raccourcis dans la feuille de partage, chrono
   verrouillé, stockage Safari contre app installée).

9. **Refonte v3 (déc. 2026, planches « Parcours v3 » validées)** : deux accueils distincts (`HomeMaison` : refaire la dernière boisson, mes recettes, « Envie du moment » = suggestion jamais par défaut ; `HomeDehors` : fond ville, Noter vite, adresses, découvertes, grains à essayer) ; **Assistant** à trois portes (Juste noter, M'accompagner = rituel à voies parallèles avec chrono total, Mode libre) ; Entry gagne `timings` et `totalMs` ; Recettes promues en onglet (Tout par défaut, matériel manquant affiché sans masquer, chai sans théière, matcha latte, ube latte, bubble tea, thé noir) ; guides de geste précis (6 étapes, vue de dessus et de côté, une lecture par étape, lecture manuelle si mouvements réduits) ; Adresses : type de lieu, toucher la carte, recherche Nominatim **facultative** ; thèmes de Lemur-nim par zone et conditions, appliqués automatiquement (fête > thème perso > météo > saison) ; une sauvegarde sans boisson **fusionne** au lieu d'effacer ; Journal : recherche et bande des 7 jours ; Tendances : carte Lattes ; sachets : process, notes, parfum, date limite, dernières préparations.
   **Écarts assumés v3** : l'accueil Maison remplace les anneaux « Cette semaine » par une ligne de chiffres menant à Tendances (les anneaux restent dans Tendances) ; la carte « Lattes » n'affiche un lait ou un sirop « habituel » qu'au-delà de la moitié des lattes (deux au minimum) ; le guide de latte art de la voie Lait s'ouvre toujours sur la rosetta.
