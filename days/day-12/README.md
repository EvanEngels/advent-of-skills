# Jour 12 — Qui a cassé le jouet ?

> **Techno :** Git · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *Déboguer avec Git — retrouver le commit qui a introduit un bug par dichotomie avec `git bisect`, l'automatiser avec `git bisect run`, et rendre le dépôt intact.*

## Pourquoi c'est utile

« Ça marchait la semaine dernière. » Entre-temps, 200 commits sont passés, et personne ne sait lequel a tout cassé. Les relire un par un prend l'après-midi. `git bisect` coupe l'historique en deux à chaque test : **8 essais suffisent pour 200 commits**, 17 pour 100 000. Et avec `git bisect run`, c'est un script qui fait les essais à ta place pendant que tu prends un café.

C'est l'outil que peu de développeurs connaissent et que tous ceux qui le connaissent adorent. Il marche sur n'importe quel projet, dans n'importe quel langage, tant que tu sais écrire un test qui dit « marche » ou « cassé ».

## Ce que tu dois faire

La machine à emballer de l'atelier calculait très bien le nombre de rubans. Depuis, des dizaines de lutins ont commité, et maintenant elle se trompe. Dans `solutions/day-12/<ton-login>/trouve.sh`, écris le script qui trouve le coupable :

```bash
./trouve.sh <dépôt> <bon-commit>
```

- `<dépôt>` est le chemin d'un dépôt git. Sa branche `main` est extraite, et son dernier commit (`HEAD`) est **cassé**.
- `<bon-commit>` est un commit où le jouet **marchait** : un tag (`v1.0`), un hash complet ou un hash court.
- Le script affiche sur la sortie standard le **hash complet** (40 caractères) du **premier commit cassé**, seul sur sa ligne, et se termine avec le code `0`.

Chaque dépôt contient, à la racine, le test des lutins : **`./verifier.sh`**. Lancé à la racine du dépôt, il répond par son code de sortie :

| Code | Signification |
|---|---|
| `0` | le jouet marche |
| `1` | le jouet est cassé |
| `125` | impossible à tester : à ce commit, le jouet ne se lance même pas |

## Les règles exactes

- Le **premier commit cassé** est le commit cassé dont tous les parents marchent. Une fois le bug introduit, il reste dans tous les commits qui suivent.
- La sortie standard ne contient **que** le hash, suivi d'un retour à la ligne. Tout le reste (ce qu'affiche `git bisect`, tes messages) part sur la sortie d'erreur ou nulle part.
- Le script doit marcher **quel que soit le dossier d'où on le lance** : le dépôt n'est pas forcément le dossier courant.
- Les commits marqués `125` ne disent rien : ni bons, ni cassés. Il y en a dans certains dépôts, mais jamais juste avant le fautif, il y a donc toujours une seule réponse possible.
- L'historique peut contenir des **branches fusionnées** (des merges), et le fautif peut être sur une de ces branches.
- **Efficacité :** sur un dépôt de 200 commits, `./verifier.sh` doit être lancé **12 fois au plus**. Essayer les commits un par un ne passe pas.
- **Rends le dépôt intact :** après ton script, la recherche est terminée, le dépôt est de nouveau sur la branche `main`, au même commit, et aucun fichier n'a changé.
- **Sans exactement deux arguments**, un message d'usage sur la sortie d'erreur, rien sur la sortie standard, et le code `2`.

## Pour commencer

Le dossier [`starter/`](starter) contient `trouve.sh`, avec les étapes à écrire, et `fabrique-depot.sh`, qui fabrique un dépôt d'entraînement de 60 commits, avec un fautif différent à chaque fois.

```bash
mkdir -p solutions/day-12/<ton-login>
```

```bash
cp days/day-12/starter/* solutions/day-12/<ton-login>/
```

```bash
cd solutions/day-12/<ton-login> && sh fabrique-depot.sh atelier
```

Avant d'automatiser, fais une recherche **à la main** : `cd atelier`, puis `git bisect start`, `git bisect bad`, `git bisect good v1.0`, et à chaque étape lance `./verifier.sh` et réponds `git bisect good`, `bad` ou `skip`. Tu verras git sauter d'un commit à l'autre. Termine par `git bisect reset`. Ensuite, écris le script, et essaie-le :

```bash
./trouve.sh atelier v1.0
```

N'ajoute pas le dossier `atelier` à ta PR : c'est un dépôt d'entraînement.

## Comment c'est testé

Les tests fabriquent des dépôts git, lancent ton script dessus avec `bash trouve.sh <dépôt> <bon-commit>`, puis comparent sa réponse au vrai fautif. Ils comptent aussi combien de fois `./verifier.sh` a été lancé.

| Test | Ce qui est vérifié |
|---|---|
| Petit dépôt | 20 commits, bon commit donné par un tag : le hash complet du fautif, seul sur sa ligne, et le code 0. |
| Dépôt intact | Après ton script : plus de recherche en cours, branche `main` extraite, même commit, aucun fichier modifié. |
| Cas limites | Le fautif juste après le bon commit (donné par un hash court), puis le fautif tout au bout, sur `HEAD`. |
| Code 125 | Une série de commits impossibles à tester, au milieu de l'historique, avant puis après le fautif. |
| Merges | Un historique avec des branches fusionnées, le fautif sur une branche, puis sur `main`. |
| 200 commits | Le bon fautif, avec `./verifier.sh` lancé 12 fois au plus. |
| Dépôts aléatoires | 12 dépôts de 15 à 120 commits, avec ou sans merges et commits impossibles à tester. |
| Arguments | Sans argument, puis avec un seul : un message sur stderr, rien sur stdout, le code 2. |

Quand un test échoue, la sortie montre la commande lancée, le fautif attendu avec son message de commit, ce que ton script a affiché, son code de sortie et la fin de ses erreurs. Pour les dépôts aléatoires, elle donne aussi la **graine** pour fabriquer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 12 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Python 3 et git sur ta machine.

## Tester

```bash
./scripts/check.sh 12 <ton-login>
```

## Indices (sans spoiler)

- **`git bisect run <commande>`** lance la commande à chaque étape et lit son code de sortie : 0 pour bon, 1 à 124 (sauf 125) pour cassé, 125 pour « je ne sais pas ». Regarde bien le tableau de `verifier.sh`…
- **`git bisect start <cassé> <bon>`** démarre la recherche et donne les deux bornes d'un coup.
- **Où lancer git :** `cd` dans le dépôt, ou `git -C <dépôt> …` pour chaque commande.
- **Récupérer le hash :** à la fin de la recherche, git le dit dans une phrase. Mais tant que tu n'as pas fait `git bisect reset`, il garde aussi le premier commit cassé dans une référence, que `git rev-parse` sait lire. Cherche du côté de `refs/bisect/`.
- **Dans quel ordre :** `git bisect reset` efface cette référence. Lis-la avant.
- **Rendre le dépôt intact, même en cas d'erreur :** `trap '…' EXIT` lance une commande à la sortie du script, quelle qu'en soit la raison.
- **Faire taire git :** `>/dev/null` pour la sortie standard, `2>/dev/null` pour les erreurs. Avec `set -e`, attention aux commandes qui finissent avec un code non nul.
- **Les merges :** `git bisect` sait les gérer tout seul. Une option existe pour ne suivre que la branche principale ; ici, elle te ferait accuser le merge au lieu du vrai fautif.

## Pour aller plus loin (non testé)

- `git bisect log` affiche le déroulé d'une recherche, et `git bisect replay` le rejoue : pratique pour partager une enquête avec un collègue.
- `git bisect start --term-old=avant --term-new=apres` cherche autre chose qu'un bug : le commit où une fonction est apparue, où un test est devenu lent…
- Sur un vrai projet, ton test peut être `npm test`, `pytest -x` ou `cargo test` : essaie `git bisect run` sur l'un de tes dépôts.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [`git bisect`](https://git-scm.com/docs/git-bisect), la documentation officielle, avec `bisect run` et le code 125
- [Pro Git — Déboguer avec Git](https://git-scm.com/book/fr/v2/Utilitaires-Git-D%C3%A9boguer-avec-Git), en français
- [Le code de sortie d'une commande](https://www.gnu.org/software/bash/manual/html_node/Exit-Status.html), dans le manuel de Bash
