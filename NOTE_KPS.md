# Note pour KPS – « Le pingouin prend la page ! »

**Site déployé** : <https://flavien-prm.github.io/axiomx/>. Il se teste dans un navigateur, sans installation.

## Où est le jeu ?

Sur la **page principale**, dès l'arrivée : le bloc central « Le village du musée, avec Pingu ». Après l'écran d'intro (« Jouer avec Pingu »), on déplace Pingu avec les flèches, ZQSD ou WASD (Maj pour glisser), ou avec le pavé tactile sur mobile. On interagit avec Espace ou Entrée.

Pingu est animé **uniquement** à partir de la planche de sprites fournie : atlas JSON, transparence, retournement horizontal pour la gauche (créditée à teh_supar_hackr).

## Les éléments HTML détournés

Pas de canvas : le monde du jeu **est** la page. Les collisions sont calculées sur la **position réelle** des éléments (`getBoundingClientRect`, voir `js/game/collisions.js`), et le pixel art les habille en CSS.

| Élément HTML | Rôle dans le jeu |
|---|---|
| `<article>` (une par salle) | **Maison** du village : bloc solide habillé par son sprite, avec titre, description et état verrouillé ou ouvert |
| `<button>` porte de maison | **Porte** : Espace devant elle ouvre la salle ; cadenas tant que la roulette ne l'a pas ouverte |
| `<ul>` / `<li>` de décor | **Murs** du village : sapins, arbres, haies, barrières, caisses (seul le tronc des arbres bloque, grâce à une hitbox partielle) |
| `<p>` panneaux | **Panneaux de musée** qu'on lit en s'approchant (village et mur de chaque salle) |
| `<article class="work-card">` | **Vitrines** des œuvres, obstacles à contourner. Leur `<button>` ouvre la carte à retourner |
| `<figure>` PNJ | **Personnages** solides (jardinier, chercheuse, robot bibliothécaire, astronaute, inventeur, chat…) |
| `<ul class="objectives">` | **Rayonnage** de la salle, qui est aussi la **liste d'objectifs cochés** |
| `<button class="lever">` | **Levier** qui ouvre la porte de la réserve de l'Atelier (la grille cesse d'être solide) |
| `<form class="code-door">` + `<input>` | **Porte à code** du placard de la Galerie des Heureux Hasards |
| `<dialog>` + `<form>` | **Terminal d'énigme** et **découverte d'une œuvre** : la carte qui se retourne |
| `<ol>` frise | **Mur** du hub, où se placent les œuvres restaurées |
| `<div>` table de roulette | Meuble solide ; son `<button>` est le levier de la roulette |

## Débloquer « Pingu Panic »

Trouver les **trois jetons Pingu** :

1. **Village** : tout au sud-est, derrière les sapins, un objet brillant.
2. **Interface** : dans le pied de page, le « journal de bord » parle du prompt de l'**obscure** IA. Ce mot souligné est cliquable.
3. **Galerie des Heureux Hasards** (à débloquer par la roulette) : le chat garde un placard à code. Indice du chat et de la conservatrice : l'année de la pénicilline, **1928**.

Une **porte secrète ★** apparaît alors dans le hub (mur de droite). Pingu Panic dure 30 s et se joue dans le village, qui est encore détourné :

- les **titres `<h2>` des maisons s'envolent** et deviennent des obstacles mobiles (choc : Pingu est sonné, étoiles, −1 point) ;
- les **chemins** (`<div class="path">`) deviennent des **plaques de glace** où Pingu roule plus vite ;
- maisons, arbres et haies restent des murs ;
- des `<span>` jetons de mémoire apparaissent à ramasser.

Le jeu affiche le score, le chronomètre, un message de fin et le meilleur score. Il est facultatif et ne bloque jamais la visite.
