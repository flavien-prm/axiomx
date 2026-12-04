# AxiomX — ChronoMuseum

**Un musée interactif des réussites de l’Humanité, de 2026 à 2046.**

Projet réalisé dans le cadre de la **Nuit de l’Info 2026**.

🌐 **Visiter le musée : [axiomx.p-flavien07.workers.dev](https://axiomx.p-flavien07.workers.dev/)**

## Le concept

En 2046, Tux revient d’un musée consacré aux réussites de l’Humanité, mais ses souvenirs s’effacent. Le visiteur l’aide à reconstruire cette mémoire en explorant le ChronoMuseum.

Le musée imagine les découvertes, inventions et avancées qui jalonnent la période **2026–2046**. Chaque œuvre est une anticipation, reliée par son cartel à une vraie découverte d’aujourd’hui (son « héritage réel »).

## Une visite sous forme de jeu

Le visiteur découvre le musée depuis un Grand Hall en pixel art, avec Tux comme personnage jouable.

- **Quatre galeries thématiques** : les Liens, le Vivant, la Terre, la Matière & le Temps.
- **Une roulette de progression** ouvre les galeries au fil de la visite. Elle est guidée par le Croupier, qui adapte le parcours au profil du visiteur.
- **Des œuvres à restaurer** : chaque galerie présente trois ou quatre souvenirs fragmentés, avec leur récit complet.
- **Un objet clé et une épreuve par galerie** permettent de restaurer les souvenirs.
- **Une collection de cartes**, des jetons de mémoire et des cadres d’avatar récompensent la progression.
- **Un Pavillon Éphémère** rassemble les crédits, le livre d’or et le récapitulatif de la visite.
- **Une salle secrète**, ouverte par la case rare « ??? » de la roulette : quatre mini-jeux derrière ses tableaux et la borne d’arcade Tux Panic, jouable avec les trois jetons Tux cachés dans le musée.
- **Une musique d’ambiance** en boucle, que l’on peut couper à tout moment.

La roulette reprend les codes visuels du casino, mais sans argent réel, mise ni pari. Les jetons ne s’achètent pas et ne peuvent pas être perdus.

## Une expérience accessible

Le musée peut aussi être consulté sans jouer, grâce au mode **Visite libre**.

Le menu « Accessibilité et confort » propose notamment :

- un mode FALC (Facile à lire et à comprendre) ;
- plusieurs tailles de texte et un contraste renforcé ;
- la réduction des animations ;
- des commandes tactiles ;
- la lecture audio des cartels ;
- des interactions accessibles au clavier et des éléments HTML sémantiques.

## Technologies

Le projet repose sur des technologies web natives :

- **HTML** pour la structure et les éléments interactifs ;
- **CSS** pour l’interface, les décors et les animations ;
- **JavaScript (modules ES)** pour le jeu, les interactions et la progression ;
- **JSON** pour les données des galeries, des œuvres et des dialogues ;
- **Web Speech API** pour la lecture audio des cartels ;
- **Web Audio API** pour les effets sonores générés à la volée.

Aucun framework ni étape de compilation n’est nécessaire. Le site est statique et peut être servi par un hébergement web classique.

### Le guide du Croupier

Le Croupier-guide utilise par défaut un moteur local à base de règles pondérées. Il tient compte de la progression, des thèmes consultés, du temps de lecture et des résultats aux épreuves pour orienter le parcours.

Dans cette configuration, le guide ne fait aucun appel réseau et ne nécessite aucune clé d’API.

## Jouer en ligne

Ouvrir directement :

**[https://axiomx.p-flavien07.workers.dev/](https://axiomx.p-flavien07.workers.dev/)**

Aucune installation n’est nécessaire.

## Lancer le projet en local

Le projet ne nécessite aucune dépendance. Il faut toutefois utiliser un serveur web local, car les données JSON sont chargées par JavaScript.

Depuis le dossier du projet :

```bash
python -m http.server 8046
```

Puis ouvrir [http://localhost:8046](http://localhost:8046).

Un autre serveur statique peut convenir, par exemple l’extension Live Server de VS Code ou `npx serve`.

### Tester le musée entièrement débloqué

Ajouter `?unlock=true` à l’adresse :

[http://localhost:8046/?unlock=true](http://localhost:8046/?unlock=true)

Ce mode de test débloque les galeries, les œuvres, les jetons Tux et le Pavillon Éphémère. L’option « Recommencer la visite » dans le menu permet de réinitialiser la progression.

## Commandes

| Action | Commande |
|---|---|
| Déplacer Tux | Flèches directionnelles, ZQSD ou WASD |
| Courir | Maj |
| Interagir | Espace ou Entrée à proximité d’un élément |
| Interagir à la souris | Cliquer sur l’élément à portée de Tux |
| Ouvrir le menu | Bouton ☰ ou touche M |
| Fermer une fenêtre | Échap |
| Lire la suite d’un dialogue | Espace, Entrée ou clic |

Sur écran tactile, les commandes adaptées sont proposées.

## Organisation du projet

| Dossier / fichier | Contenu |
|---|---|
| `index.html` | Point d’entrée du musée et interface principale |
| `css/` | Styles de l’interface, des salles et des éléments du jeu |
| `js/main.js` | Initialisation et orchestration du musée |
| `js/game/` | Moteur de jeu, déplacements, collisions et scènes |
| `js/museum/` | Visite libre, frise chronologique, mini-jeux et contenus du musée |
| `js/casino/` | Roulette, fiches des œuvres, album de cartes, récompenses et mini-jeux de la salle secrète |
| `js/guide/` | Croupier-guide et logique de recommandation |
| `js/core/` | État du musée et sauvegarde de la progression |
| `js/a11y/` | Fonctions d’accessibilité |
| `js/ui/` | Dialogues, transitions, intro de la porte, musique et sons |
| `js/egg/` | Jetons cachés et mini-jeu secret |
| `data/` | Données des galeries, œuvres, dialogues et récompenses |
| `assets/` | Illustrations, sprites, décors et ressources graphiques |
| `tools/` | Scripts de génération et de préparation des ressources |

## Crédits et ressources

- **Tux** : personnage créé par Larry Ewing avec The GIMP. Le sprite RPG utilisé dans le jeu a été dessiné par l’équipe à partir de cette mascotte.
- **Portraits de Tux** : sprites issus de TuxMath, extraits par sonicfan32 (The Spriters Resource). TuxMath © Tux4Kids.
- **Personnages et meubles** : pack *Modern Interiors* de LimeZu, version gratuite, avec personnages recolorés par l’équipe. Le pack impose notamment des conditions d’utilisation non commerciale et de crédit.
- **Décors, objets, jetons et Croupier** : créations pixel art originales de l’équipe.
- **Tableaux** : illustrations préparées par l’équipe, notamment à l’aide d’outils de génération d’images.
- **Polices** : Press Start 2P, VT323 et Crimson Pro, distribuées sous SIL Open Font License.
- **Musique** : « Positive Chill Hop » de zephiramusic.
- **Sons** : effets générés directement dans le navigateur avec Web Audio API.
- **Logo** : logo ChronoMuseum réalisé pour le projet.

Les crédits et les conditions propres aux ressources tierces restent applicables indépendamment de la licence du code.

## Licence

Le **code original** du projet (HTML, CSS, JavaScript, données JSON, scripts de `tools/`) est distribué sous licence **MIT**. Voir le fichier [`LICENSE`](LICENSE).

La licence MIT **ne couvre pas** les ressources tierces, qui gardent leurs propres conditions :

| Ressource | Fichiers | Conditions |
|---|---|---|
| *Modern Interiors* (LimeZu, version gratuite) | `assets/npc/`, `assets/tiles/mi-*.png` | Usage non commercial uniquement, crédit obligatoire |
| Portraits de Tux (TuxMath, © Tux4Kids) | `assets/tux-spritesheet.png`, `assets/tux-portrait.png` | Conditions de Tux4Kids |
| Tux (Larry Ewing) | personnage | Crédit à l’auteur |
| Musique (zephiramusic) | `assets/audio/` | Conditions de l’auteur |
| Polices (Google Fonts) | chargées en ligne | SIL Open Font License 1.1 |
| Tableaux et logo | `assets/paintings/`, `assets/logo/` | Non couverts par la licence MIT |

En particulier, le pack LimeZu interdit tout usage commercial : le projet dans son ensemble ne peut donc pas être réutilisé commercialement sans remplacer ces ressources.
