# Note pour KPS – « Le pingouin prend la page ! »

**Site déployé** : <https://flavien-prm.github.io/axiomx/>. Il se teste dans un navigateur, sans installation.

## Où est le jeu ?

Sur la **page principale**, en plein écran, dès l'arrivée : la cour de ChronoMuseum, avec Tux. Après l'écran d'intro (« Jouer avec Tux »), on déplace Tux avec les flèches, ZQSD ou WASD (Maj pour glisser), en cliquant où l'on veut aller, ou avec le pavé tactile sur mobile. On interagit avec Espace ou Entrée.

Tux est animé **uniquement** à partir de la planche de sprites fournie (TuxMath, extraite par sonicfan32 ; Tux de Larry Ewing) : atlas JSON, transparence, retournement horizontal pour la gauche.

## Les éléments HTML détournés

Pas de canvas : le monde du jeu **est** la page. Les collisions sont calculées sur la **position réelle** des éléments (`getBoundingClientRect`, voir `js/game/collisions.js`), et le pixel art les habille en CSS.

| Élément HTML | Rôle dans le jeu |
|---|---|
| `<article>` (une par salle) | **Pavillon** de la cour du musée : bloc solide habillé par son sprite, avec titre, description et état verrouillé ou ouvert |
| `<button>` porte de pavillon | **Porte** : ses deux battants s'ouvrent et Tux entre ; elle tremble avec un cadenas tant que la roulette ne l'a pas ouverte |
| `<ul>` / `<li>` de décor | **Murs** de la cour : ifs taillés, marronniers, buis, grilles, bancs, réverbères (seul le tronc des arbres bloque, grâce à une hitbox partielle) |
| `<p>` panneaux | **Pupitres et cartels** : leur texte s'affiche dans la boîte de dialogue du jeu |
| `<article class="work-card">` | **Tableaux** en cadre doré derrière un cordon de velours, obstacles à contourner. Leur `<button>` ouvre la carte à retourner |
| `<figure>` PNJ | **Personnages** solides (jardinier, chercheuse, robot bibliothécaire, astronaute, inventeur, chat…) |
| `<ul class="objectives">` | **Rayonnage** de la salle, qui est aussi la **liste d'objectifs cochés** |
| `<button class="lever">` | **Levier** qui ouvre la porte de la réserve de l'Atelier (la grille cesse d'être solide) |
| `<form class="code-door">` + `<input>` | **Porte à code** du placard de la Galerie des Heureux Hasards |
| `<dialog>` + `<form>` | **Terminal d'énigme** et **découverte d'une œuvre** : la carte qui se retourne |
| `<ol>` frise | **Mur** du hub, où se placent les œuvres restaurées |
| `<div>` table de roulette | Meuble solide ; son `<button>` est le levier de la roulette |
| `<nav>` plan du musée | **Mini-carte** en haut à droite : salle actuelle qui clignote, compteur d'œuvres |

## Débloquer « Tux Panic »

Trouver les **trois jetons Tux** (ou ouvrir le site avec `?unlock=true` pour tout débloquer) :

1. **Cour** : tout au sud-est, derrière les ifs taillés, un objet brillant.
2. **Interface** : dans le menu ☰, rubrique « À propos », le « journal de bord » parle du prompt de l'**obscure** IA. Ce mot souligné est cliquable.
3. **Galerie des Heureux Hasards** (à débloquer par la roulette) : le chat garde un placard à code. Indice du chat et de la conservatrice : l'année de la pénicilline, **1928**.

Une **porte secrète ★** apparaît alors dans le hub (mur de droite). Tux Panic dure 30 s et se joue dans la cour, qui est encore détourné :

- les **titres `<h2>` des maisons s'envolent** et deviennent des obstacles mobiles (choc : Tux est sonné, étoiles, −1 point) ;
- les **chemins** (`<div class="path">`) deviennent des **plaques de glace** où Tux roule plus vite ;
- pavillons, arbres et haies restent des murs ;
- des `<span>` jetons de mémoire apparaissent à ramasser.

Le jeu affiche le score, le chronomètre, un message de fin et le meilleur score. Il est facultatif et ne bloque jamais la visite.
