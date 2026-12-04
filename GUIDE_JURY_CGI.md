# Guide du jury — Défi CGI
## AxiomX · « All in sur l’expérience utilisateur »

**Projet :** AxiomX — ChronoMuseum  
**Site en ligne :** https://axiomx.p-flavien07.workers.dev/  
**Défi :** CGI — All in sur l’expérience utilisateur

## 1. Où trouver la fonctionnalité et comment l’utiliser

La mécanique casino est intégrée au parcours principal du musée : elle sert à découvrir les galeries, à adapter la visite et à récompenser la découverte des œuvres. Elle n’est pas isolée dans une page annexe.

### Roulette de progression

1. Ouvrir le site et commencer la visite.
2. Dans le Grand Hall, rejoindre la roulette au centre.
3. Consulter les probabilités affichées à côté de la roue : elles indiquent les chances réelles du prochain tirage.
4. Lancer la roulette. Elle ouvre progressivement une galerie encore verrouillée. Une case rare « ??? » peut révéler une salle secrète.

La roulette n’utilise aucun argent réel. Il n’y a ni mise, ni achat de jetons, ni perte d’argent. Les probabilités sont calculées dans le jeu et affichées au visiteur.

### Jetons et récompenses

Les jetons de mémoire sont gagnés en restaurant des œuvres. Ils servent à matérialiser la progression et peuvent débloquer certains cadres d’avatar. Ils n’ont aucune valeur monétaire et ne sont pas achetables.

### Album de cartes

Le menu du musée permet d’ouvrir l’album de cartes, inspiré des jeux de collection (TCG). Les cartes correspondent aux œuvres restaurées. L’album montre la collection acquise et les cartes qu’il reste à découvrir.

### Défi « Vrai ou bluff ? »

Après avoir restauré au moins une œuvre, retourner voir le Croupier dans le Grand Hall et lancer le défi « Vrai ou bluff ? ». Le Croupier présente une affirmation liée à une œuvre restaurée. Le visiteur doit décider si elle est vraie ou inventée. Le résultat fait évoluer le comportement du Croupier et peut donner une récompense en jetons.

### Références casino supplémentaires

- **Case mystère « ??? »** : tirage rare qui ouvre une salle secrète.
- **Probabilités visibles** : les chances de chaque résultat sont affichées à côté de la roulette.
- **Album TCG** : collection de cartes liées aux œuvres.
- **Cadres d’avatar** : récompenses à débloquer au fil de la progression.
- **Sons et musique d’ambiance** : activables ou désactivables dans l’interface.
- **Page 404 thématisée** : erreur présentée comme une mauvaise case du musée, avec Tux en croupier.
- **Visite surprise** : entrée aléatoire dans le parcours.
- **Tux Panic** : mini-jeu bonus de 30 secondes, débloqué après avoir trouvé les trois jetons Tux cachés.

## 2. Quelle valeur la mécanique apporte-t-elle ?

La roulette donne un rythme à la découverte du musée : elle évite de présenter toutes les galeries comme une simple liste et transforme le choix de la prochaine salle en moment de jeu.

Les probabilités visibles rendent le hasard compréhensible. Les jetons et les cartes matérialisent les découvertes. Le bluff ajoute une interaction de vérification des connaissances après la visite d’une œuvre. Toutes ces mécaniques restent liées au contenu culturel du musée et à la progression du visiteur.

Aucune mécanique ne fait intervenir d’argent réel.

## 3. Comment intervient la composante intelligente ?

Le Croupier-guide utilise par défaut un **moteur local de recommandation à règles pondérées**, implémenté en JavaScript dans `js/guide/local-provider.js` et `js/guide/profile.js`.

Il ne s’agit pas d’un appel à un LLM ni d’un modèle distant dans la configuration livrée. Le choix de la prochaine galerie est effectué localement à partir du profil de visite.

Le score d’une galerie combine quatre critères :

| Critère | Pondération | Rôle |
|---|---:|---|
| Nouveauté | 35 % | Favorise les thèmes que le visiteur n’a pas encore explorés |
| Affinité | 25 % | Prend en compte le temps de lecture consacré aux thèmes |
| Confort | 20 % | Rapproche la difficulté de la salle du niveau estimé à partir des réussites |
| Progression du récit | 20 % | Favorise l’ouverture des galeries principales au début du parcours |

Une légère variation pseudo-aléatoire reproductible départage les scores proches. Le Croupier explique ensuite son choix en fonction du critère dominant.

Le profil est construit à partir de la progression locale : galeries ouvertes, œuvres restaurées, thèmes consultés, temps de lecture, tentatives et réussites aux épreuves. Le guide adapte également le niveau de détail des cartels et propose des indices progressifs.

Le défi « Vrai ou bluff ? » ajuste la fréquence de ses affirmations inventées en fonction des bluffs repérés ou manqués par le visiteur.

**Modèle / API :** aucun modèle externe n’est appelé dans la version remise. Le fournisseur API présent dans le code est un point d’extension facultatif derrière un proxy serveur ; il n’est pas activé dans la configuration livrée (`guide-endpoint` est vide). Le parcours et les énigmes restent fonctionnels sans réseau.

## 4. Comment lancer le projet

### Démonstration en ligne

https://axiomx.p-flavien07.workers.dev/

Le site est accessible depuis un navigateur, sans installation.

### Lancement local

Le projet est statique et ne nécessite aucune dépendance. Depuis le dossier du projet :

```bash
python -m http.server 8046
```

Puis ouvrir http://localhost:8046.

Pour une démonstration de test avec le musée débloqué :

http://localhost:8046/?unlock=true

## 5. Parcours conseillé pour le jury

Pour voir rapidement les principales mécaniques :

1. Commencer une visite et explorer le Grand Hall.
2. Utiliser la roulette et regarder les probabilités affichées.
3. Entrer dans une galerie, trouver son objet clé et terminer l’épreuve pour restaurer les œuvres.
4. Ouvrir l’album de cartes et les cadres d’avatar depuis le menu.
5. Revenir voir le Croupier pour essayer « Vrai ou bluff ? ».
6. Continuer jusqu’à la case mystère « ??? » et découvrir la salle secrète.
7. Repérer les trois jetons Tux cachés pour débloquer Tux Panic.

Le mode `?unlock=true` est prévu pour les tests locaux et permet d’inspecter rapidement le contenu débloqué.

---

**À retenir :** la mécanique casino est le fil conducteur de la progression dans le musée ; le Croupier utilise un système de recommandation adaptatif local ; aucune mise ni aucun argent réel ne sont utilisés.
