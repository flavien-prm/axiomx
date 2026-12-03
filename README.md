# ChronoMuseum – Musée des réussites de l'Humanité (2006 → 2046)

Projet de la **Nuit de l'Info 2026**. Il répond en un seul site à trois cahiers des charges :

- **Sujet national** : « Votre musée des réussites de l'Humanité » (période 2026 → 2046) ;
- **Défi CGI** : « All in sur l'expérience utilisateur » (mécanique casino + IA utile, sans argent réel) ;
- **Défi KPS** : « Le pingouin prend la page ! » (jeu jouable sur la page principale, avec des éléments HTML détournés et la mascotte, Tux).

Tux revient de 2046 : ses souvenirs du musée s'effacent. Le joueur apparaît dans le **Grand Hall** d'un musée classique (vue de dessus, pixel art façon RPG 2D : marbre en damier, boiseries, lustre, tapis rouge). Au fond du hall, **une porte par galerie** ; au centre, la **roulette** ouvre les portes une à une, guidée en secret par le **Croupier-guide**, une IA de recommandation.

Derrière chaque porte, **un monde dans le thème de la galerie**, avec quatre tableaux voilés (« souvenir fragmenté ») et un **objet clé** caché dans le décor. Son épreuve restaure les souvenirs un par un :

| Salle | Monde | Objet clé (année) | Épreuve |
|---|---|---|---|
| 1 · Galerie des Liens | atelier d'ardoise et de néons | Console d'archive / Noyau A.E.G.I.S. (2038) | Exploration des Archives : 4 inventions cachées dans une fresque de 2038, avec loupe et radar |
| 2 · Galerie du Vivant | serre-laboratoire | Séquenceur Cellulaire (2040) | Réparer 4 bases d'un brin d'ADN |
| 3 · Galerie de la Terre | jardin, ruisseau, éoliennes | Voile Solaire Orbitale (2042) | Orienter 4 miroirs relais pour guider le faisceau |
| 4 · Galerie de l'Horizon | pont d'observation spatial | Capsule Temporelle 2066 (2046) | Ranger 4 souvenirs dans le compartiment de leur année |
| Bonus · Le Pavillon Éphémère | coulisses (rideau de velours du hall) | Terminal des Créateurs (2026) | Livre d'or, crédits, récapitulatif |

Les œuvres vont de **2006 à 2046** : des **faits réels** (cellules iPS 2006, CRISPR 2012, Philae 2014, Accord de Paris 2015, solaire 2020, James Webb 2022) et des **anticipations** imaginées après 2026, toujours signalées comme telles. Des PNJ expliquent les galeries, dont des scientifiques réels (Geoffrey Hinton, Fei-Fei Li, Emmanuelle Charpentier, Katalin Karikó, Valérie Masson-Delmotte, John Mather), marqués d'une étoile. Tout le musée est aussi consultable **sans jouer** (mode « Visite libre »).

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

**Pour tester** : <http://localhost:8046/?unlock=true> débloque tout le musée à 100 % (toutes les galeries, toutes les œuvres, les trois jetons Tux, le Pavillon Éphémère). « Recommencer la visite » (menu ☰) remet à zéro.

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
| **Grand Hall** (portes des galeries = `button`, plaques = `p`, registre = `ul`, table de roulette, Croupier, album, cadres, porte secrète) | [js/game/hall.js](js/game/hall.js) |
| **Mondes des galeries** et Pavillon Éphémère (tableaux = `article`, PNJ = `figure`, objet clé, sortie) | [js/game/worlds.js](js/game/worlds.js) |
| Briques communes (positionnement en tuiles, tableau voilé, PNJ 4 directions, objet clé, porte) | [js/game/kit.js](js/game/kit.js) |
| **Mini-jeux des objets clés** (objets cachés, ADN, faisceau, capsule) | [js/museum/minigames.js](js/museum/minigames.js) |
| Fiche d'une œuvre (tableau en grand + cartel adapté) | [js/casino/work-dialog.js](js/casino/work-dialog.js) |
| Album de cartes (TCG) | [js/casino/album.js](js/casino/album.js) |
| Cadres d'avatar | [js/casino/avatar.js](js/casino/avatar.js), règles dans [data/rewards.json](data/rewards.json) |
| **Données de contenu** (galeries, œuvres, cartels, PNJ et dialogues, mini-jeux) | [data/rooms.json](data/rooms.json) |
| Tableaux de la Galerie des Liens | [assets/paintings/](assets/paintings/) |
| Phrases du Croupier (moteur local, versions FALC) | [data/guide.json](data/guide.json) |
| **Progression et mémoire** (galeries, souvenirs, jetons, sauvegarde locale) | [js/core/state.js](js/core/state.js), [js/core/store.js](js/core/store.js) |
| **Guide IA** (façade, profil, moteur local, emplacement API) | [js/guide/](js/guide/) : `guide.js`, `profile.js`, `local-provider.js`, `api-provider.js` |
| **Moteur de jeu et collisions sur les éléments HTML** | [js/game/engine.js](js/game/engine.js), [js/game/collisions.js](js/game/collisions.js), [js/game/input.js](js/game/input.js), [js/game/sprite.js](js/game/sprite.js) |
| Frise 2006 → 2046 (verticale, une ligne par souvenir) | [js/museum/timeline.js](js/museum/timeline.js) |
| Visite libre | [js/museum/free-tour.js](js/museum/free-tour.js) |
| Terminal des Créateurs (livre d'or, crédits, récapitulatif) | [js/museum/creators.js](js/museum/creators.js) |
| **Accessibilité** (préférences, synthèse vocale, annonces) | [js/a11y/](js/a11y/) |
| Sons de casino (synthétisés, désactivés par défaut) | [js/ui/sound.js](js/ui/sound.js) |
| **Page 404** | [404.html](404.html) |
| **Easter egg** (jetons Tux, Tux Panic) | [js/egg/secret-tokens.js](js/egg/secret-tokens.js), [js/egg/pingu-panic.js](js/egg/pingu-panic.js) |
| Styles | [css/base.css](css/base.css), [css/world.css](css/world.css), [css/casino.css](css/casino.css) |
| Outils (sprites de Tux, PNJ, décors) | [tools/](tools/) : `draw_tux_rpg.py`, `npc_art.py`, `world_art.py`, `prepare_tux.py`, `generate_pixel_art.py`, `museum_art.py` |

### Architecture en bref

- `main.js` charge le contenu, crée l'état (`MuseumState`), le guide (`createGuide`) et le moteur (`GameEngine`), puis relie les scènes.
- Une **scène** (Grand Hall, monde d'une galerie, Pavillon Éphémère) est un arbre HTML construit à partir des données. Le moteur ne connaît pas son contenu : il lit les éléments `[data-solid]` (obstacles) et `[data-interact]` (boutons d'interaction) **après leur mise en page**, avec `getBoundingClientRect`.
- Toute interaction du jeu est un vrai `<button>` : on peut s'en approcher avec Tux et appuyer sur Espace, cliquer dessus, ou l'atteindre avec Tab. Le jeu entier se joue donc aussi au clavier seul, à la souris ou au tactile.
- **Clic pour se déplacer** : un clic (ou un toucher) dans le jeu fait marcher Tux jusqu'au point ou jusqu'à l'objet visé, avec un chemin calculé (parcours en largeur sur une grille de 12 px qui contourne les obstacles).
- **Portes** : les battants s'ouvrent, Tux entre, puis un fondu en « iris » mène à la scène suivante. Une porte fermée tremble et affiche son cadenas.
- La caméra suit Tux avec un zoom qui remplit l'écran, en `translate3d` dans une boucle `requestAnimationFrame` (60 i/s). Le zoom avance par tiers (1, 4/3, 5/3…) : chaque pixel du dessin tombe sur un nombre entier de pixels de l'écran, donc le pixel art reste net. Une marge de « plafond » au-dessus du mur du fond évite que le HUD ne cache les tableaux.
- Tux est un sprite RPG en 4 directions (repos, marche à 4 temps, course), ancré par les pieds, sur des cases de 48 × 48 px sans fond parasite.

### Compatibilité navigateurs

Testé sous Chromium (Chrome, Edge). Pour Firefox et Safari, le code évite ce qui s'y comporte différemment : positionnement par classe (`.at`) plutôt que par sélecteur d'attribut sur `style`, aucun filtre (`drop-shadow`, `blur`) sur ce qui bouge, zoom par paliers entiers en pixels du dessin, aucune lecture de mise en page à chaque image, `image-rendering: pixelated`. `:has()` sert seulement à des détails visuels (Firefox ≥ 121, Safari ≥ 15.4).
- Le reste du code ne parle au guide qu'à travers `js/guide/guide.js` : on peut changer de fournisseur (local ou API) sans toucher au jeu.

## Options d'accessibilité

Menu **☰** en haut à gauche (touche M), rubrique **Accessibilité et confort** :

- **Visite libre** (menu ☰, écran d'intro et lien d'évitement) : toutes les salles et tous les cartels, sans déplacer Tux ;
- **mode FALC** (cartels, dialogues des PNJ, phrases du Croupier, intro) ;
- **taille du texte** (normale, grande, très grande) et **contraste élevé** ;
- **réduire les animations** (respecte aussi `prefers-reduced-motion`) : roulette quasi instantanée, transitions et texte instantanés ;
- **commandes tactiles** (affichées automatiquement sur écran tactile) ;
- **sons** désactivés par défaut ;
- lecture audio des cartels (**Web Speech API**, bouton « Écouter ») ;
- dialogues, mini-jeux (zones focusables au clavier dans la fresque, boutons ailleurs) et cartels en HTML, annoncés via `aria-live` ; fenêtres en `<dialog>` natif (focus piégé, Échap) ; focus visible ; textes alternatifs.

## Crédits et licences

| Asset | Source | Licence / mention |
|---|---|---|
| Tux en jeu, 4 directions (`assets/tux-rpg.png`, `assets/tux-rpg.json`) | Dessin original de l'équipe d'après **Tux** (créé par **Larry Ewing** avec The GIMP), par [tools/draw_tux_rpg.py](tools/draw_tux_rpg.py) | CC0 pour le dessin ; Tux reste l'œuvre de Larry Ewing. |
| Portraits de Tux (intro, avatar, 404 : `assets/tux-spritesheet.png`) | Sprites de **TuxMath** extraits par **sonicfan32** (The Spriters Resource). TuxMath © Tux4Kids. | Crédités ici, dans le menu ☰ (« À propos ») et dans le Terminal des Créateurs. Découpage et transparence seulement. |
| Personnages (`assets/npc/*.png`) et meubles (`assets/tiles/mi-*.png`) | **Modern Interiors** (version gratuite v2.2) de **LimeZu**, personnages recolorés par [tools/npc_art.py](tools/npc_art.py) | Licence du pack : usage non commercial autorisé, modification autorisée, revente interdite, crédit demandé. |
| Hall, sols, décors des mondes, objets clés (`assets/world/*.png`), Croupier, jetons, cadenas | Pixel art original de l'équipe, généré par [tools/world_art.py](tools/world_art.py) et [tools/generate_pixel_art.py](tools/generate_pixel_art.py) | CC0. Aucune tuile ni aucun bâtiment copié d'un jeu existant. |
| Tableaux de la Galerie des Liens (`assets/paintings/`) | Illustrations fournies par l'équipe (générées par IA, recadrées) | — |
| Polices | Press Start 2P, VT323, Crimson Pro (Google Fonts) | SIL Open Font License |
| Toiles des galeries 2 à 4 | Émojis Unicode sur fond peint en CSS (une image peut être ajoutée par le champ `image` de l'œuvre) | — |
| Sons | Synthétisés en direct (Web Audio API) | — |

### Préparation des images

```powershell
python -m pip install pillow
python tools/prepare_tux.py
python tools/generate_pixel_art.py
python tools/draw_tux_rpg.py
python tools/world_art.py
python tools/npc_art.py
```

`prepare_tux.py` enlève le damier de fond de la planche de Tux (détection case par case, puis remplissage depuis les bords pour ne pas effacer le ventre blanc), découpe chaque image, écrit l'atlas `assets/tux-atlas.json` et le portrait `assets/tux-portrait.png`. Il réutilise les fonctions de découpage de `prepare_spritesheet.py`.

`generate_pixel_art.py` dessine les tuiles originales puis appelle `museum_art.py`, qui extrait les meubles du pack Modern Interiors (chemin par défaut : `~/Downloads/Modern_Interiors_Free_v2.2.zip`). `draw_tux_rpg.py` dessine Tux en 4 directions, `world_art.py` les sols et décors des mondes, `npc_art.py` recolore les personnages du pack (cheveux, haut, bas ; la peau, les yeux et les joues ne sont jamais modifiés).

Animations de Tux en jeu : `idle-*`, `walk-*` (4 images), `run-*` (Maj) dans les 4 directions, `read` (lecture), `cheer` (célébrations), `hurt` (Tux Panic). Portraits TuxMath : `portrait`, `front` (intro, avatar, 404).

## Licence du code

Code et contenus textuels de l'équipe : libres de réutilisation (comme les archives de la Nuit de l'Info dans notre exposition éphémère…).
