# Guide pour le jury CGI – « All in sur l'expérience utilisateur »

Projet : **ChronoMuseum – Musée des réussites de l'Humanité (2026 → 2046)**, Nuit de l'Info 2026.

## 1. Où se trouve la fonctionnalité et comment l'utiliser

La fonctionnalité **est** la page principale : le Casino du Futur, rotonde à coupole de verre, est l'entrée du musée, au centre de la cour.

1. Ouvrir le site : <https://flavien-prm.github.io/axiomx/> (ou en local, voir §5).
2. Écran d'intro : « Jouer avec Tux », « Visite libre (sans jeu) » ou « Passer ».
3. Déplacer Tux (flèches, ZQSD ou WASD, clic sur la destination ; pavé tactile sur mobile) jusqu'à la rotonde au tapis rouge, puis **Espace** devant la porte (un clic sur le bâtiment y mène directement). Chaque interaction est aussi un bouton atteignable avec Tab ou cliquable.
4. Dans le hub : approcher la table et **lancer la roulette**. Elle s'arrête sur une salle, dont la porte s'ouvre dans la cour.
5. Dans une salle : chaque carte grise est un **souvenir effacé**. Résoudre son énigme la retourne : l'œuvre reprend ses couleurs et son cartel complet s'affiche.
6. À 80 % de la salle (jauge avec repère 80 % en haut du jeu), revenir au hub : la roulette peut tourner à nouveau.
7. Toutes les salles terminées : le dôme **2046** s'illumine. On y écrit sa propre réussite pour 2046.

Le Croupier-guide parle dans la boîte de dialogue en bas du jeu (Espace ou clic pour avancer). « Conseil du Croupier », dans le menu ☰ en haut à gauche, donne à tout moment la prochaine étape.

**Tester vite** : ouvrir le site avec `?unlock=true` débloque tout le musée à 100 %.

## 2. Mécanique casino retenue et valeur ajoutée

**Mécanique principale : la roulette de progression** (`js/casino/roulette.js`, `spin()` dans `js/main.js`).

- La roue a une case par salle. Chaque tour ouvre une salle encore fermée, jamais la même.
- On ne peut la relancer qu'après avoir exploré à 80 % la salle ouverte : la roulette rythme la visite au lieu de la court-circuiter.
- Le résultat **paraît** dû au hasard (rotation de 4 à 5 s, arrêt jamais pile au centre de la case, cliquetis de la bille). En réalité, la case d'arrivée est choisie à l'avance par le Croupier-guide selon le parcours du visiteur.
- Avec « réduire les animations », la roue s'arrête presque instantanément.

**Valeur pour l'utilisateur :**

- **pas de paralysie du choix** devant sept salles : on sait toujours quoi faire ensuite ;
- **un parcours personnalisé et cohérent** : thèmes complémentaires, difficulté adaptée, grandes salles d'abord ;
- **une surprise qui motive** sans jamais bloquer : la visite libre donne accès à tout, sans jouer.

**Mécaniques casino secondaires, toutes au service de la visite :**

- **jetons de mémoire** : gagnés uniquement en restaurant des œuvres et en résolvant des énigmes (récompensent l'apprentissage, jamais le hasard). Ils ne se dépensent pas et ne s'achètent pas ; ils alimentent la jauge « Mémoire du musée » et débloquent des cadres d'avatar ;
- **cartes à retourner** : chaque œuvre est une carte face cachée, grise et floue, avec un cartel à trous (« Vac_in un_vers_l »). Pour un lecteur d'écran : « Souvenir effacé, à restaurer » ;
- **collection de cartes façon TCG** : album par salle, rareté (commune, rare, légendaire), ligne « Héritage », cartes manquantes visibles.

Aucun argent réel, aucun pari, aucune mise : on ne perd jamais rien, il n'y a ni game over ni chronomètre dans le parcours principal.

## 3. Comment l'IA intervient (modèle, API ou algorithme)

Le **Croupier-guide du futur** (`js/guide/`) accompagne Tux du début à la fin. Par défaut, c'est un **moteur local** à base de règles pondérées et de modèles de phrases : il ne fait aucun appel réseau et ne contient aucune clé d'API.

### Entrée : le profil du visiteur (`profile.js`)

Calculé à partir de la sauvegarde locale :

- thèmes déjà vus (étiquettes des salles ouvertes et des œuvres restaurées) ;
- **intérêt par thème** : temps de lecture des cartels, cumulé par étiquette et ramené entre 0 et 1 ;
- temps passé par salle, nombre de lectures, temps de lecture moyen ;
- énigmes ratées par salle, taux de réussite ;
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

- « Tu as exploré la santé. Salle Connexions complétera ton parcours avec la coopération et le numérique. »
- « Les dernières énigmes étaient coriaces. Atelier des Inventeurs farfelus est plus accessible. »

### Autres rôles utiles

- **Adaptation des cartes** (`adaptCard`) : version FALC ; niveau de détail selon le rythme de lecture (lecteur rapide : l'essentiel ; lecteur attentif : « Pour aller plus loin » affiché d'office) ; lien avec l'œuvre déjà restaurée la plus proche (étiquettes communes).
- **Contextualisation** : chaque cartel relie l'œuvre à son héritage réel, avec l'écart en années.
- **Indices progressifs** (`hint`) : 1er essai raté, encouragement et premier indice ; 2e, deuxième indice et une mauvaise réponse retirée ; 3e, indice factuel (année de l'héritage, première œuvre de la frise).
- **Bluffeur du « Vrai ou bluff ? »** (`makeBluff`) : il génère une affirmation vraie, ou fausse (année décalée, ou héritage d'une autre œuvre). Il **adapte son taux de bluff** au joueur : 0,5 + 0,1 × (bluffs démasqués − fois piégé), borné entre 0,3 et 0,7.
- **Dialogues de parcours** : salle à 80 %, jackpot, roulette bloquée (avec le nombre exact de souvenirs restants), ouverture du dôme 2046.

### Brancher une vraie API plus tard

`js/guide/api-provider.js` est l'emplacement prévu. Il suffit de renseigner `<meta name="guide-endpoint">` dans `index.html` avec l'URL d'un **proxy serveur**, qui détient la clé : jamais de clé côté client. Le proxy reçoit `{ task, payload }` et renvoie `{ text }`. En cas d'absence, d'erreur ou de délai dépassé (2,5 s), on retombe sur le moteur local. Le choix de la salle et la validation des énigmes restent locaux, pour rester déterministes et vérifiables.

## 4. Références casino supplémentaires (bonus)

1. **Page 404 thématisée** (`404.html`) : « Mauvaise case ! La bille est tombée hors du musée », Tux en croupier derrière une table de roulette, bouton de retour au hub. Démo : lien « Une case perdue ? » dans le menu ☰ (« À propos »), ou n'importe quelle adresse inexistante du site.
2. **Mode aléatoire** : bouton « 🎲 Visite surprise » en Visite libre, qui ouvre une œuvre au hasard.
3. **Avatars thématisés** : 11 cadres originaux autour du portrait de Tux (jeton de casino, carte à jouer, roulette, un par salle, 2046), débloqués par paliers de jetons gagnés ou par salle terminée. Menu ☰ « Cadres d'avatar », ou miroir « Cadres » dans le hub.
4. **« Vrai ou bluff ? »** : énigme de certaines œuvres, et défi bonus au comptoir du Croupier dans le hub (+1 jeton, une fois par œuvre).
5. **Jackpot de salle** : quand une salle atteint 100 %, bandeau sobre, pluie de jetons (supprimée si animations réduites), son, Tux joue de l'accordéon, +5 jetons.
6. **Sons de casino discrets** : cliquetis de la bille, jetons, retournement de carte, jackpot. Synthétisés en Web Audio, **désactivés par défaut** (menu ☰, « Accessibilité et confort »).
7. **Easter egg des jetons Tux** : trois jetons cachés (cour, menu, salle) ouvrent une **porte secrète** dans le hub.
8. **Mini-jeu « Tux Panic »** derrière la porte secrète : 30 s, score, chronomètre, meilleur score sauvegardé.
9. **Carte à cartel à trous** et **album TCG** avec raretés : vocabulaire des jeux de cartes.
10. **Tapis vert futuriste** (sol du hub), table de roulette, **jetons dans l'interface** (compteur, favicon), Croupier à visière et nœud papillon, rosace-roulette au fronton de la rotonde, rayons dorés « objet obtenu » quand une œuvre est restaurée.

## 5. Lancer le projet, ou le lien du site

- En ligne : <https://flavien-prm.github.io/axiomx/>
- En local, depuis la racine du dépôt :

```powershell
python -m http.server 8046
```

puis ouvrir <http://localhost:8046>. Aucune installation ni configuration : HTML, CSS et JavaScript natifs.

Pour tester rapidement : `?unlock=true` débloque tout ; « Recommencer la visite » (menu ☰) remet la visite à zéro (les préférences d'accessibilité sont gardées).
