# Guide pour le jury CGI – « All in sur l'expérience utilisateur »

Projet : **ChronoMuseum – Musée des réussites de l'Humanité (2006 → 2046)**, Nuit de l'Info 2026.

## 1. Où se trouve la fonctionnalité et comment l'utiliser

La fonctionnalité **est** la page principale : le visiteur apparaît dans le **Grand Hall** du musée, dont la table de roulette occupe le centre. Au fond du hall, une porte par galerie.

1. Ouvrir le site : <https://flavien-prm.github.io/axiomx/> (ou en local, voir §5).
2. Écran d'intro : « Jouer avec Tux », « Visite libre (sans jeu) » ou « Passer ».
3. Déplacer Tux (flèches, ZQSD ou WASD, clic sur la destination ; pavé tactile sur mobile) jusqu'à la table, puis **Espace** devant le bouton « Lancer la roulette » (un clic sur la table y mène directement). Chaque interaction est aussi un bouton atteignable avec Tab ou cliquable.
4. La roulette s'arrête sur une galerie : sa porte s'ouvre au fond du hall.
5. Derrière la porte, un monde dans le thème de la galerie : quatre tableaux voilés (« souvenir fragmenté ») et un **objet clé** qui scintille (★). Son épreuve restaure les souvenirs un par un ; chaque tableau restauré s'ouvre sur sa fiche complète.
6. Les 4 souvenirs restaurés (le plan, en haut à droite, affiche « 4/4 souvenirs »), revenir au hall : la roulette peut tourner à nouveau.
7. Les quatre galeries restaurées : le **rideau de velours** du hall se lève sur le Pavillon Éphémère (coulisses, crédits, livre d'or où l'on écrit sa propre réussite).

Le Croupier-guide parle dans la boîte de dialogue en bas du jeu (Espace ou clic pour avancer). « Conseil du Croupier », dans le menu ☰ en haut à gauche, donne à tout moment la prochaine étape.

**Tester vite** : ouvrir le site avec `?unlock=true` débloque tout le musée à 100 %.

## 2. Mécanique casino retenue et valeur ajoutée

**Mécanique principale : la roulette de progression** (`js/casino/roulette.js`, `spin()` dans `js/main.js`).

- La roue a une case par galerie. Chaque tour ouvre une galerie encore fermée, jamais la même.
- On ne peut la relancer qu'après avoir restauré les souvenirs de la galerie ouverte : la roulette rythme la visite au lieu de la court-circuiter.
- Le résultat **paraît** dû au hasard (rotation de 4 à 5 s, arrêt jamais pile au centre de la case, cliquetis de la bille). En réalité, la case d'arrivée est choisie à l'avance par le Croupier-guide selon le parcours du visiteur.
- Avec « réduire les animations », la roue s'arrête presque instantanément.

**Valeur pour l'utilisateur :**

- **pas de paralysie du choix** devant quatre portes : on sait toujours quoi faire ensuite ;
- **un parcours personnalisé et cohérent** : thèmes complémentaires, difficulté adaptée, grandes salles d'abord ;
- **une surprise qui motive** sans jamais bloquer : la visite libre donne accès à tout, sans jouer.

**Mécaniques casino secondaires, toutes au service de la visite :**

- **jetons de mémoire** : gagnés uniquement en restaurant des souvenirs et au « Vrai ou bluff ? » (récompensent l'apprentissage, jamais le hasard). Ils ne se dépensent pas et ne s'achètent pas ; ils alimentent la jauge « Mémoire du musée » et débloquent des cadres d'avatar ;
- **tableaux voilés** : chaque œuvre est un « souvenir fragmenté » jusqu'à sa restauration, puis l'effet « objet obtenu » révèle le tableau. Pour un lecteur d'écran : « Tableau voilé : souvenir fragmenté, verrouillé » ;
- **collection de cartes façon TCG** : album par galerie, rareté (commune, rare, légendaire), ligne « Héritage », cartes manquantes visibles.

Aucun argent réel, aucun pari, aucune mise : on ne perd jamais rien, il n'y a ni game over ni chronomètre dans le parcours principal.

## 3. Comment l'IA intervient (modèle, API ou algorithme)

Le **Croupier-guide du futur** (`js/guide/`) accompagne Tux du début à la fin. Par défaut, c'est un **moteur local** à base de règles pondérées et de modèles de phrases : il ne fait aucun appel réseau et ne contient aucune clé d'API.

### Entrée : le profil du visiteur (`profile.js`)

Calculé à partir de la sauvegarde locale :

- thèmes déjà vus (étiquettes des salles ouvertes et des œuvres restaurées) ;
- **intérêt par thème** : temps de lecture des cartels, cumulé par étiquette et ramené entre 0 et 1 ;
- temps passé par salle, nombre de lectures, temps de lecture moyen ;
- erreurs par galerie, taux de réussite ;
- résultats au « Vrai ou bluff ? » ;
- préférence FALC.

### Choix de la salle de la roulette (`local-provider.js`, `scoreRoom`)

Pour chaque salle encore fermée :

```
score = 0.35 × nouveauté   (part des thèmes de la salle jamais vus : parcours complémentaire)
      + 0.25 × affinité    (intérêt maximal du visiteur pour un thème de la salle)
      + 0.20 × confort     (1 − |difficulté de la salle − niveau estimé| / 2, niveau = 1 + 2 × taux de réussite)
      + 0.20 × récit       (bonus aux trois grandes salles tant qu'elles ne sont pas toutes ouvertes)
      + variation reproductible ±0.03 (graine de la sauvegarde) pour départager les ex æquo
```

La salle au meilleur score gagne. Le **facteur dominant** choisit l'explication donnée au joueur, par exemple :

- « Tu as exploré la santé. La Galerie des Liens complétera ton parcours avec l'IA et la communication. »
- « Les dernières épreuves étaient coriaces. La Galerie de la Terre est plus accessible. »

### Autres rôles utiles

- **Adaptation des cartes** (`adaptCard`) : version FALC ; niveau de détail selon le rythme de lecture (lecteur rapide : l'essentiel ; lecteur attentif : « Pour aller plus loin » affiché d'office) ; lien avec l'œuvre déjà restaurée la plus proche (étiquettes communes).
- **Contextualisation** : chaque cartel relie l'œuvre à son héritage réel, avec l'écart en années.
- **Indices dans les épreuves** : radar « tu chauffes » de la fresque, rappel des paires A-T / C-G, indice « fait réel ou anticipation » pour la capsule ; PNJ dont la réplique change avec la progression.
- **Bluffeur du « Vrai ou bluff ? »** (`makeBluff`) : il génère une affirmation vraie, ou fausse (année décalée, ou héritage d'une autre œuvre). Il **adapte son taux de bluff** au joueur : 0,5 + 0,1 × (bluffs démasqués − fois piégé), borné entre 0,3 et 0,7.
- **Dialogues de parcours** : galerie restaurée, jackpot, roulette bloquée (avec le nombre exact de souvenirs restants), lever du rideau du Pavillon Éphémère.

### Brancher une vraie API plus tard

`js/guide/api-provider.js` est l'emplacement prévu. Il suffit de renseigner `<meta name="guide-endpoint">` dans `index.html` avec l'URL d'un **proxy serveur**, qui détient la clé : jamais de clé côté client. Le proxy reçoit `{ task, payload }` et renvoie `{ text }`. En cas d'absence, d'erreur ou de délai dépassé (2,5 s), on retombe sur le moteur local. Le choix de la galerie et la validation des épreuves restent locaux, pour rester déterministes et vérifiables.

## 4. Références casino supplémentaires (bonus)

1. **Page 404 thématisée** (`404.html`) : « Mauvaise case ! La bille est tombée hors du musée », Tux en croupier derrière une table de roulette, bouton de retour au musée. Démo : lien « Une case perdue ? » dans le menu ☰ (« À propos »), ou n'importe quelle adresse inexistante du site.
2. **Mode aléatoire** : bouton « 🎲 Visite surprise » en Visite libre, qui ouvre une œuvre au hasard.
3. **Avatars thématisés** : 11 cadres originaux autour du portrait de Tux (jeton de casino, carte à jouer, roulette, un par galerie, coulisses), débloqués par paliers de jetons gagnés ou par galerie restaurée. Menu ☰ « Cadres d'avatar », ou miroir « Cadres » dans le Grand Hall.
4. **« Vrai ou bluff ? »** : défi bonus auprès du Croupier, dans le Grand Hall, sur les œuvres déjà restaurées (+1 jeton, une fois par œuvre).
5. **Jackpot de galerie** : quand une galerie atteint 100 %, bandeau sobre, pluie de jetons (supprimée si animations réduites), son, Tux saute de joie, +5 jetons.
6. **Sons de casino discrets** : cliquetis de la bille, jetons, retournement de carte, jackpot. Synthétisés en Web Audio, **désactivés par défaut** (menu ☰, « Accessibilité et confort »).
7. **Easter egg des jetons Tux** : trois jetons cachés (Grand Hall, menu, Galerie de la Terre) ouvrent une **porte secrète** dans le hall.
8. **Mini-jeu « Tux Panic »** derrière la porte secrète : 30 s, score, chronomètre, meilleur score sauvegardé.
9. **Album TCG** avec raretés : vocabulaire des jeux de cartes.
10. **Table de roulette au tapis vert** au centre du hall, **jetons dans l'interface** (compteur, favicon), Croupier à visière et nœud papillon, rayons dorés « objet obtenu » quand une œuvre est restaurée.

## 5. Lancer le projet, ou le lien du site

- En ligne : <https://flavien-prm.github.io/axiomx/>
- En local, depuis la racine du dépôt :

```powershell
python -m http.server 8046
```

puis ouvrir <http://localhost:8046>. Aucune installation ni configuration : HTML, CSS et JavaScript natifs.

Pour tester rapidement : `?unlock=true` débloque tout ; « Recommencer la visite » (menu ☰) remet la visite à zéro (les préférences d'accessibilité sont gardées).
