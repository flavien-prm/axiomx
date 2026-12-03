# Le Casino du Futur – Musée des réussites de l'Humanité (2026 → 2046)

Projet de la **Nuit de l'Info 2026**. Il répond en un seul site à trois cahiers des charges :

- **Sujet national** : « Votre musée des réussites de l'Humanité » (période 2026 → 2046) ;
- **Défi CGI** : « All in sur l'expérience utilisateur » (mécanique casino + IA utile, sans argent réel) ;
- **Défi KPS** : « Le pingouin prend la page ! » (jeu jouable sur la page principale, avec des éléments HTML détournés et la mascotte Pingu).

Pingu revient de 2046 : ses souvenirs du musée s'effacent. Le joueur explore un village en vue de dessus (pixel art façon RPG portable des années 2000). Chaque maison est une salle du musée ; la roulette du **Casino du Futur** (le hub) ouvre les salles une à une, guidée en secret par le **Croupier-guide**, une IA de recommandation. Tout le musée est aussi consultable **sans jouer** (mode « Visite libre »).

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

## Déploiement

Site 100 % statique : GitHub Pages sert directement la racine du dépôt.
Dans GitHub : *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`*.
Le fichier `.nojekyll` désactive le traitement Jekyll. GitHub Pages sert automatiquement `404.html` pour toute adresse inconnue.

## Où trouver quoi

| Élément | Fichiers |
|---|---|
| Page principale (HUD, jeu, visite libre, fenêtres) | [index.html](index.html) |
| **Roulette de progression** (vue et rotation) | [js/casino/roulette.js](js/casino/roulette.js), orchestration dans `spin()` de [js/main.js](js/main.js) |
| Hub (intérieur du Casino : table, Croupier, frise, album, cadres, porte secrète) | [js/casino/hub.js](js/casino/hub.js) |
| **Salles** (intérieurs, cartes, PNJ, levier, porte à code) | [js/game/rooms.js](js/game/rooms.js) |
| Village (maisons = `article`, décor = `li`, panneaux = `p`) | [js/game/village.js](js/game/village.js) |
| Cartes à retourner + cartel adapté | [js/casino/work-dialog.js](js/casino/work-dialog.js) |
| Énigmes (choix, héritage, Vrai ou bluff ?, frise, tri, objet à rapporter) | [js/casino/puzzles.js](js/casino/puzzles.js) |
| Album de cartes (TCG) | [js/casino/album.js](js/casino/album.js) |
| Cadres d'avatar | [js/casino/avatar.js](js/casino/avatar.js), règles dans [data/rewards.json](data/rewards.json) |
| **Données de contenu** (salles, œuvres, cartels, énigmes, dialogues) | [data/rooms.json](data/rooms.json) |
| Plan du village | [data/village.json](data/village.json) |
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
| **Easter egg** (jetons Pingu, Pingu Panic) | [js/egg/secret-tokens.js](js/egg/secret-tokens.js), [js/egg/pingu-panic.js](js/egg/pingu-panic.js) |
| Styles | [css/base.css](css/base.css), [css/world.css](css/world.css), [css/casino.css](css/casino.css) |
| Outils (préparation de la planche, génération du pixel art) | [tools/](tools/) |

### Architecture en bref

- `main.js` charge le contenu, crée l'état (`MuseumState`), le guide (`createGuide`) et le moteur (`GameEngine`), puis relie les scènes.
- Une **scène** (village, hub, salle, 2046) est un arbre HTML construit à partir des données. Le moteur ne connaît pas son contenu : il lit les éléments `[data-solid]` (obstacles) et `[data-interact]` (boutons d'interaction) **après leur mise en page**, avec `getBoundingClientRect`.
- Toute interaction du jeu est un vrai `<button>` : on peut s'en approcher avec Pingu et appuyer sur Espace, cliquer dessus, ou l'atteindre avec Tab. Le jeu entier se joue donc aussi au clavier seul, à la souris ou au tactile.
- Le reste du code ne parle au guide qu'à travers `js/guide/guide.js` : on peut changer de fournisseur (local ou API) sans toucher au jeu.

## Options d'accessibilité

Bouton **Accessibilité** dans l'en-tête :

- **Visite libre** (bouton dans l'en-tête, sur l'écran d'intro et en lien d'évitement) : toutes les salles et tous les cartels, sans déplacer Pingu ;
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
| Planche de sprites de Pingu (`assets/source/pingu-spritesheet-original.webp`, convertie en `assets/pingu-spritesheet.png`) | Fournie par l'équipe ; mention sur la planche : **« Ripped by teh_supar_hackr – Please credit if used »** (The Spriters Resource) | Créditée ici, dans le pied de page et sur la page 404. Pingu est un personnage dont les droits appartiennent à leurs détenteurs ; utilisé uniquement parce que le défi KPS impose sa mascotte, dans un cadre non commercial. Les images ne sont ni redessinées ni modifiées : découpage, transparence et retournement horizontal seulement. |
| Tuiles, maisons, décor, PNJ, Croupier, jetons, cadenas (`assets/tiles/*.png`) | Pixel art original de l'équipe, généré par [tools/generate_pixel_art.py](tools/generate_pixel_art.py) | CC0. Aucune tuile copiée d'un jeu existant, aucun pack externe utilisé. |
| Illustrations des œuvres | Émojis Unicode affichés par la police du système | — |
| Sons | Synthétisés en direct (Web Audio API) | — |

### Préparation de la planche de Pingu

```powershell
python -m pip install pillow
python tools/prepare_spritesheet.py --contact
```

Le script convertit le fond magenta en vraie transparence (y compris les bords anticrénelés), détecte chaque image (la planche n'est pas sur une grille régulière), écrit l'atlas `assets/pingu-atlas.json` (x, y, largeur, hauteur de chaque image + animations) et, avec `--contact`, une planche de contrôle numérotée.

Animations utilisées : `idle` (deux premières lignes), `walk` (3e ligne), `slide` (glisse sur la glace, avec Maj), `read` (journal sur le tonneau : lecture d'une œuvre), `trumpet` et `accordion` (célébrations, jackpot), `roll` / `hit` / `stars` (Pingu Panic), `front` (intro, avatar, salle 2046, 404). La direction gauche est obtenue par retournement horizontal.

## Licence du code

Code et contenus textuels de l'équipe : libres de réutilisation (comme les archives de la Nuit de l'Info dans notre exposition éphémère…).
