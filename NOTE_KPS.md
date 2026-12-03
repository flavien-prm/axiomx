# Note pour KPS – « Le pingouin prend la page ! »

**Site déployé** : <https://flavien-prm.github.io/axiomx/>. Il se teste dans un navigateur, sans installation.

## Où est le jeu ?

Sur la **page principale**, en plein écran, dès l'arrivée : le Grand Hall de ChronoMuseum, avec Tux. Après l'écran d'intro (« Jouer avec Tux »), on déplace Tux avec les flèches, ZQSD ou WASD (Maj pour courir), en cliquant où l'on veut aller, ou avec le pavé tactile sur mobile. On interagit avec Espace ou Entrée.

Tux est la mascotte d'un bout à l'autre : un sprite RPG en 4 directions (repos, marche, course, joie, choc) dessiné par l'équipe d'après le Tux de Larry Ewing (`tools/draw_tux_rpg.py`) ; les portraits (intro, avatar, 404) viennent de la planche TuxMath fournie (extraite par sonicfan32).

## Les éléments HTML détournés

Pas de canvas : le monde du jeu **est** la page. Les collisions sont calculées sur la **position réelle** des éléments (`getBoundingClientRect`, voir `js/game/collisions.js`), et le pixel art les habille en CSS.

| Élément HTML | Rôle dans le jeu |
|---|---|
| `<button class="gallery-door">` | **Porte d'une galerie** au fond du Grand Hall : ses battants s'ouvrent et Tux entre ; elle tremble, cadenas affiché, tant que la roulette ne l'a pas ouverte |
| `<p class="door-plaque">` | **Plaque** au-dessus de chaque porte (numéro et nom de la salle) |
| `<button class="velvet-curtain">` | **Rideau de velours** du Pavillon Éphémère, qui se lève quand les quatre galeries sont restaurées |
| `<ul class="hall-register">` | **Registre** du hall, qui est aussi la **liste d'objectifs** (galeries fermées, ouvertes, restaurées) |
| `<div class="roulette-table">` | Meuble solide ; son `<button>` lance la roulette |
| `<article class="painting">` | **Tableau** accroché au mur d'une galerie, voilé (« souvenir fragmenté ») tant qu'il n'est pas restauré ; son `<button>` ouvre la fiche |
| `<p class="floor-label">` | **Plaque de laiton** du tableau, qui s'allume une fois le souvenir restauré |
| `<figure class="npc">` | **Personnages** solides, qui se tournent vers Tux quand il leur parle (dont des scientifiques réels, marqués ★) |
| `<div class="station">` + `<button>` | **Objet clé** de la galerie (console, séquenceur, station, capsule) : solide, il scintille et lance l'épreuve |
| `<div class="stream">` | **Ruisseau** de la Galerie de la Terre : un mur d'eau, franchissable seulement par le pont |
| `<button class="room-cartel">` | **Cartel de salle** : son texte s'affiche dans la boîte de dialogue du jeu |
| `<dialog>` | **Épreuves** des objets clés (fresque à objets cachés, ADN, miroirs, capsule) et **fiche d'une œuvre** |
| `<nav>` plan du musée | **Mini-carte** en haut à droite : position de Tux dans le hall, galerie actuelle et ses souvenirs restaurés |

## Débloquer « Tux Panic »

Trouver les **trois jetons Tux** (ou ouvrir le site avec `?unlock=true` pour tout débloquer) :

1. **Grand Hall** : tout au sud-est, derrière le palmier, un objet brillant.
2. **Interface** : dans le menu ☰, rubrique « À propos », le « journal de bord » parle du prompt de l'**obscure** IA. Ce mot souligné est cliquable.
3. **Galerie de la Terre** (à ouvrir par la roulette) : tout en haut à droite, derrière la station de réception.

Une **porte secrète ★** apparaît alors dans le Grand Hall (côté droit). Tux Panic dure 30 s et se joue dans le hall, qui est encore détourné :

- les **plaques `<p>` des portes s'envolent** et deviennent des obstacles mobiles (choc : Tux est sonné, étoiles, −1 point) ;
- les **tapis rouges** (`<div class="carpet">`) deviennent des **plaques de glace** où Tux file plus vite ;
- murs, colonnes, bustes et table restent des obstacles ;
- des `<span>` jetons de mémoire apparaissent à ramasser.

Le jeu affiche le score, le chronomètre, un message de fin et le meilleur score. Il est facultatif et ne bloque jamais la visite.
