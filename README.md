# ChronoMuseum – Musée des réussites de l'Humanité (2026 → 2046)

Projet de la **Nuit de l'Info 2026**. Il répond en un seul site à trois cahiers des charges :

- **Sujet national** : « Votre musée des réussites de l'Humanité » (période 2026 → 2046) ;
- **Défi CGI** : « All in sur l'expérience utilisateur » (mécanique casino + IA utile, sans argent réel) ;
- **Défi KPS** : « Le pingouin prend la page ! » (jeu jouable sur la page principale, avec des éléments HTML détournés et la mascotte, Tux).

Tux revient de 2046 : ses souvenirs du musée s'effacent. Le joueur explore la cour d'un musée classique parisien en vue de dessus (pixel art façon RPG portable : pavillons en pierre de taille, toits mansardés, ifs taillés, réverbères). Chaque pavillon est une salle du musée ; la roulette du **Casino du Futur** (le hub) ouvre les salles une à une, guidée en secret par le **Croupier-guide**, une IA de recommandation. Tout le musée est aussi consultable **sans jouer** (mode « Visite libre »).

Le jeu occupe **tout l'écran** : l'interface est intégrée au jeu (plaques dorées, menu ☰ en haut à gauche, plan du musée en haut à droite, boîte de dialogue RPG en bas).

- **Site déployé** : <https://flavien-prm.github.io/axiomx/> (GitHub Pages, à activer : voir « Déploiement »)
- **Guide pour le jury CGI** : [GUIDE_JURY_CGI.md](GUIDE_JURY_CGI.md)
- **Note pour KPS** : [NOTE_KPS.md](NOTE_KPS.md)

## Lancer le projet en local

Aucune dépendance, aucune compilation : HTML, CSS et JavaScript (modules ES) natifs.
Le site charge ses données en JSON, il faut donc un petit serveur web (un simple double-clic sur `index.html` ne suffit pas) :

```powershell
python -m http.server 8046
```

Puis ouvrir <http://localhost:8046>. N'importe quel serveur statique convient (`npx serve`, extension Live Server…).

**Pour tester** : <http://localhost:8046/?unlock=true> débloque tout le musée à 100 % (toutes les salles, toutes les œuvres, les trois jetons Tux, la salle 2046). « Recommencer la visite » (menu ☰) remet à zéro.

## Déploiement

Site 100 % statique : GitHub Pages sert directement la racine du dépôt.
Dans GitHub : *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`*.
Le fichier `.nojekyll` désactive le traitement Jekyll. GitHub Pages sert automatiquement `404.html` pour toute adresse inconnue.

## Où trouver quoi

| Élément | Fichiers |
|---|---|
| Page principale (HUD, menu ☰, jeu, visite libre, fenêtres) | [index.html](index.html) |
| Boîte de dialogue RPG (déploiement, machine à écrire, ▼) | [js/ui/dialogue.js](js/ui/dialogue.js) |
| Transition « iris » entre scènes | [js/ui/transition.js](js/ui/transition.js) |
| Plan du musée (mini-carte, compteur d'œuvres) | [js/ui/minimap.js](js/ui/minimap.js) |
| **Roulette de progression** (vue et rotation) | [js/casino/roulette.js](js/casino/roulette.js), orchestration dans `spin()` de [js/main.js](js/main.js) |
| Hub (intérieur du Casino : table, Croupier, frise, album, cadres, porte secrète) | [js/casino/hub.js](js/casino/hub.js) |
| **Salles** (intérieurs, cartes, PNJ, levier, porte à code) | [js/game/rooms.js](js/game/rooms.js) |
| Cour du musée (pavillons = `article`, décor = `li`, panneaux = `p`) | [js/game/village.js](js/game/village.js) |
| Cartes à retourner + cartel adapté | [js/casino/work-dialog.js](js/casino/work-dialog.js) |
| Énigmes (choix, héritage, Vrai ou bluff ?, frise, tri, objet à rapporter) | [js/casino/puzzles.js](js/casino/puzzles.js) |
| Album de cartes (TCG) | [js/casino/album.js](js/casino/album.js) |
| Cadres d'avatar | [js/casino/avatar.js](js/casino/avatar.js), règles dans [data/rewards.json](data/rewards.json) |
| **Données de contenu** (salles, œuvres, cartels, énigmes, dialogues) | [data/rooms.json](data/rooms.json) |
| Plan de la cour du musée | [data/village.json](data/village.json) |
| Phrases du Croupier (moteur local, versions FALC) | [data/guide.json](data/guide.json) |
| **Progression et mémoire** (salles, jetons, 80 %, sauvegarde locale) | [js/core/state.js](js/core/state.js), [js/core/store.js](js/core/store.js) |
| **Guide IA** (façade, profil, moteur local, emplacement API) | [js/guide/](js/guide/) : `guide.js`, `profile.js`, `local-provider.js`, `api-provider.js` |
| **Moteur de jeu et collisions sur les éléments HTML** | [js/game/engine.js](js/game/engine.js), [js/game/collisions.js](js/game/collisions.js), [js/game/input.js](js/game/input.js), [js/game/sprite.js](js/game/sprite.js) |
| Frise 2026 → 2046 | [js/museum/timeline.js](js/museum/timeline.js) |
| Visite libre | [js/museum/free-tour.js](js/museum/free-tour.js) |
| Salle finale 2046 | [js/museum/final-room.js](js/museum/final-room.js) |
| **Accessibilité** (préférences, synthèse vocale, annonces) | [js/a11y/](js/a11y/) |
| Sons de casino (synthétisés, désactivés par défaut) | [js/ui/sound.js](js/ui/sound.js) |
| **Page 404** | [404.html](404.html) |
| **Easter egg** (jetons Tux, Tux Panic) | [js/egg/secret-tokens.js](js/egg/secret-tokens.js), [js/egg/pingu-panic.js](js/egg/pingu-panic.js) |
| Styles | [css/base.css](css/base.css), [css/world.css](css/world.css), [css/casino.css](css/casino.css) |
| Outils (préparation de la planche de Tux, génération du pixel art) | [tools/](tools/) : `prepare_tux.py`, `generate_pixel_art.py`, `museum_art.py` |

### Architecture en bref

- `main.js` charge le contenu, crée l'état (`MuseumState`), le guide (`createGuide`) et le moteur (`GameEngine`), puis relie les scènes.
- Une **scène** (village, hub, salle, 2046) est un arbre HTML construit à partir des données. Le moteur ne connaît pas son contenu : il lit les éléments `[data-solid]` (obstacles) et `[data-interact]` (boutons d'interaction) **après leur mise en page**, avec `getBoundingClientRect`.
- Toute interaction du jeu est un vrai `<button>` : on peut s'en approcher avec Tux et appuyer sur Espace, cliquer dessus, ou l'atteindre avec Tab. Le jeu entier se joue donc aussi au clavier seul, à la souris ou au tactile.
- **Clic pour se déplacer** : un clic (ou un toucher) dans le jeu fait marcher Tux jusqu'au point ou jusqu'à l'objet visé, avec un chemin calculé (parcours en largeur sur une grille de 12 px qui contourne les obstacles).
- **Portes** : les battants s'ouvrent, Tux entre, puis un fondu en « iris » mène à la scène suivante. Une porte fermée tremble et affiche son cadenas.
- La caméra suit Tux avec un zoom qui remplit l'écran, en `translate3d` dans une boucle `requestAnimationFrame` (60 i/s).
- Le reste du code ne parle au guide qu'à travers `js/guide/guide.js` : on peut changer de fournisseur (local ou API) sans toucher au jeu.

## Options d'accessibilité

Menu **☰** en haut à gauche (touche M), rubrique **Accessibilité et confort** :

- **Visite libre** (menu ☰, écran d'intro et lien d'évitement) : toutes les salles et tous les cartels, sans déplacer Tux ;
- **mode FALC** (cartels, dialogues des PNJ, phrases du Croupier, intro) ;
- **taille du texte** (normale, grande, très grande) et **contraste élevé** ;
- **réduire les animations** (respecte aussi `prefers-reduced-motion`) : roulette quasi instantanée, cartes sans retournement, flou remplacé par une opacité ;
- **commandes tactiles** (affichées automatiquement sur écran tactile) ;
- **sons** désactivés par défaut ;
- lecture audio des cartels (**Web Speech API**, bouton « Écouter ») ;
- dialogues, énigmes et cartels en HTML, annoncés via `aria-live` ; fenêtres en `<dialog>` natif (focus piégé, Échap) ; focus visible ; textes alternatifs.

## Crédits et licences

| Asset | Source | Licence / mention |
|---|---|---|
| Sprites de Tux (`assets/source/tux-spritesheet-original.png`, convertie en `assets/tux-spritesheet.png`) | Planche fournie par l'équipe : sprites de **TuxMath** extraits par **sonicfan32** (The Spriters Resource). TuxMath © Tux4Kids. Tux créé par **Larry Ewing** avec The GIMP. | Créditée ici, dans le menu ☰ (« À propos ») et sur la page 404. Les images ne sont pas redessinées : découpage, transparence et retournement horizontal seulement. |
| Intérieurs du musée et personnages (`assets/tiles/mi-*.png`, `assets/tiles/npc-*.png`) | **Modern Interiors** (version gratuite v2.2) de **LimeZu** | Licence du pack : usage non commercial autorisé, modification autorisée, revente interdite, crédit demandé. Tuiles 16×16 extraites par [tools/museum_art.py](tools/museum_art.py) et affichées ×3. |
| Extérieurs, pavillons, décor de la cour, Croupier, jetons, cadenas (autres `assets/tiles/*.png`) | Pixel art original de l'équipe, généré par [tools/generate_pixel_art.py](tools/generate_pixel_art.py) et [tools/museum_art.py](tools/museum_art.py) | CC0. Aucune tuile ni aucun bâtiment copié d'un jeu existant. |
| Polices | Press Start 2P, VT323, Crimson Pro (Google Fonts) | SIL Open Font License |
| Illustrations des œuvres | Émojis Unicode affichés par la police du système | — |
| Sons | Synthétisés en direct (Web Audio API) | — |

### Préparation des images

```powershell
python -m pip install pillow
python tools/prepare_tux.py
python tools/generate_pixel_art.py
```

`prepare_tux.py` enlève le damier de fond de la planche de Tux (détection case par case, puis remplissage depuis les bords pour ne pas effacer le ventre blanc), découpe chaque image, écrit l'atlas `assets/tux-atlas.json` et le portrait `assets/tux-portrait.png`. Il réutilise les fonctions de découpage de `prepare_spritesheet.py`.

`generate_pixel_art.py` dessine les tuiles originales puis appelle `museum_art.py`, qui dessine la cour parisienne et extrait les tuiles du pack Modern Interiors (chemin par défaut : `~/Downloads/Modern_Interiors_Free_v2.2.zip`).

Animations de Tux : `idle`, `walk`, `slide` (Maj), `read` (lecture d'une œuvre), `trumpet` et `accordion` (célébrations, jackpot), `roll` / `hit` / `stars` (Tux Panic), `front` et `portrait` (intro, avatar, dialogues, salle 2046, 404). La gauche est obtenue par retournement horizontal.

## Licence du code

Code et contenus textuels de l'équipe : libres de réutilisation (comme les archives de la Nuit de l'Info dans notre exposition éphémère…).
