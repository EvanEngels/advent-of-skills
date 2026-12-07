# Jour 07 — Le tri des lettres au Père Noël

> **Techno :** Bash · **Difficulté :** ⭐ · **Durée :** ~30 min
> **Skill à la clé :** *Bash — écrire un vrai script en ligne de commande : arguments et `case`, codes de sortie, messages sur stderr, guillemets autour des variables, et les pipelines `grep | cut | sort | uniq`.*

## Pourquoi c'est utile

Le shell est partout : dans la CI, dans les Dockerfile, sur les serveurs, dans les scripts `npm run`. Savoir enchaîner `grep`, `sort` et `uniq` te fait gagner des heures dès qu'il faut fouiller un log ou un CSV. Et savoir écrire un script **propre** (qui dit ce qui ne va pas, sort avec le bon code, ne casse pas sur un nom de fichier avec des espaces) fait la différence entre un bricolage et un outil que les autres peuvent utiliser.

## Ce que tu dois faire

Les lutins reçoivent les lettres au Père Noël dans un fichier texte, une lettre par ligne :

```
prénom;ville;cadeau
```

Écris le script `solutions/day-07/<ton-login>/lutin.sh` avec trois commandes :

| Commande | Ce qu'elle affiche |
|---|---|
| `./lutin.sh compter [fichier]` | Le nombre de lettres. |
| `./lutin.sh top <n> [fichier]` | Les `n` cadeaux les plus demandés, avec leur nombre. |
| `./lutin.sh enfants <ville> [fichier]` | Les prénoms des enfants qui habitent `ville`. |

**Sans fichier, le script lit l'entrée standard** : `./lutin.sh compter < lettres.txt` et `cat lettres.txt | ./lutin.sh top 3` doivent marcher.

## Les règles exactes

**Le fichier**

- Une ligne qui **commence par `#`** est un commentaire. Une **ligne vide** ne compte pas non plus. Toutes les autres lignes sont des lettres.
- Une lettre a exactement trois champs séparés par `;`. Un champ peut contenir des espaces (`Le Mans`, `train électrique`), jamais de `;`.
- La **dernière ligne** n'a pas toujours de retour à la ligne final : elle compte quand même.

**`compter`** affiche un seul nombre. Un fichier sans aucune lettre affiche `0`.

**`top <n>`** affiche une ligne par cadeau, `nombre cadeau` (par exemple `3 lego`), du plus demandé au moins demandé. **À égalité, les cadeaux sont rangés par ordre alphabétique**, octet par octet (l'ordre de `LC_ALL=C sort`). S'il y a moins de `n` cadeaux différents, affiche-les tous. `n` doit être un entier positif : `1`, `2`, `10`…

**`enfants <ville>`** affiche un prénom par ligne, **triés** (même ordre), **sans doublon**. La ville doit être **exactement** le deuxième champ : `enfants Paris` ne prend pas `Cormeilles-en-Parisis`, ni un enfant qui s'appelle Paris. Si aucun enfant n'habite là, n'affiche rien : ce n'est pas une erreur.

**Les erreurs** : rien sur la sortie standard, un message qui dit ce qui ne va pas sur **stderr**, et un code de sortie :

| Situation | Code |
|---|---|
| Tout s'est bien passé | `0` |
| Le fichier n'existe pas ou ne se lit pas | `1` |
| Mauvais usage : pas de commande, commande inconnue, `top` sans nombre ou avec `abc`, `0`, `-3`, `enfants` sans ville | `2` |

Exemple, avec le `lettres.txt` du starter :

```console
$ ./lutin.sh compter lettres.txt
17
$ ./lutin.sh top 3 lettres.txt
4 lego
3 vélo
2 console
$ ./lutin.sh enfants Paris lettres.txt
Adam
Léa
Nina
Noé
$ ./lutin.sh top beaucoup lettres.txt
top : le nombre doit être un entier positif, pas « beaucoup ».
$ echo $?
2
```

`console` et `jeu de société` sont tous les deux demandés 2 fois : `console` passe en premier, par ordre alphabétique. La lettre de Gabriel est un commentaire : elle ne compte pas.

## Pour commencer

Le dossier [`starter/`](starter) contient `lutin.sh`, le squelette du script, et `lettres.txt`, des lettres pour essayer.

```bash
mkdir -p solutions/day-07/<ton-login>
```

```bash
cp days/day-07/starter/* solutions/day-07/<ton-login>/
```

```bash
cd solutions/day-07/<ton-login> && ./lutin.sh compter lettres.txt
```

Si tu crées le fichier toi-même, rends-le exécutable avec `chmod +x lutin.sh` : Git garde ce droit dans le commit.

## Comment c'est testé

Les tests lancent `bash lutin.sh …` dans un dossier temporaire, avec bash 5 et les outils GNU (Debian).

| Test | Ce qui est vérifié |
|---|---|
| Le script | `lutin.sh` existe, commence par un shebang bash (`#!/usr/bin/env bash`), est exécutable et n'a pas d'erreur de syntaxe. |
| `compter` | Les commentaires et les lignes vides ne comptent pas. Un fichier sans lettre affiche `0`. |
| Dernière ligne | Un fichier sans retour à la ligne final : la dernière lettre compte. |
| `top` | Le classement, le nombre, l'ordre alphabétique à égalité, `n` plus grand que le nombre de cadeaux. |
| `enfants` | La ville exacte, le tri, pas de doublon, rien (et le code `0`) pour une ville sans enfant. |
| Entrée standard | Les trois commandes sans fichier, avec les lettres sur l'entrée standard. |
| Espaces | Les trois commandes sur `mes lettres de Noël.txt`. |
| Erreurs | Chaque cas du tableau des erreurs : le code, stderr non vide, stdout vide. |
| Fichiers aléatoires | 3 fichiers générés au hasard à chaque lancement, toutes les commandes. |

Pour `compter` et `top`, les espaces en début de ligne sont ignorés : `      4 lego` est accepté.

Quand un test échoue, la sortie affiche ce que ton script a affiché et ce qui était attendu. Pour les fichiers aléatoires, elle donne aussi la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 7 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Python 3 sur ta machine.

## Tester

```bash
./scripts/check.sh 7 <ton-login>
```

## Indices (sans spoiler)

- **Les guillemets :** `cat $fichier` découpe le nom à chaque espace. `"$fichier"`, toujours. Pareil pour la ville.
- **Le tri à égalité :** `sort -rn` inverse **tout**, y compris l'ordre alphabétique des ex-aequo. Regarde l'option `-k` de `sort` : on peut trier sur plusieurs clés, chacune dans son sens.
- **L'ordre alphabétique :** selon ta machine, `sort` ne range pas `é` au même endroit. `LC_ALL=C` donne le même ordre partout.
- **La dernière ligne :** `while read ligne` saute une dernière ligne sans retour à la ligne. `grep` et `awk`, non.
- **Les codes de sortie :** `grep` sort avec `1` quand il ne trouve rien. Avec `set -e` ou `set -o pipefail`, ça arrête ton script au mauvais moment : teste un fichier sans lettre et une ville sans enfant.
- **Un `exit` dans un pipeline** ne quitte qu'un sous-shell, pas ton script. Vérifie le fichier **avant** de lancer le pipeline.
- **Sur Mac**, `/bin/bash` est la version 3.2 (2007) : pas de tableaux associatifs (`declare -A`). Les tests tournent en bash 5, mais avec des pipelines tu n'en as pas besoin.

## Pour aller plus loin (non testé)

- `./lutin.sh villes` : le nombre de lettres par ville.
- Accepte plusieurs fichiers à la fois : `./lutin.sh compter lundi.txt mardi.txt`.
- Passe ton script dans [ShellCheck](https://www.shellcheck.net/), qui repère les pièges classiques du shell.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Bash Guide for Beginners](https://tldp.org/LDP/Bash-Beginners-Guide/html/), le guide de référence
- [ShellCheck](https://www.shellcheck.net/), pour vérifier ton script en ligne
- [`man sort`](https://man7.org/linux/man-pages/man1/sort.1.html), pour l'option `-k`
