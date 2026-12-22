# Jour 22 — La chaîne de montage

> **Techno :** Make · **Difficulté :** ⭐ · **Durée :** ~45 min
> **Skill à la clé :** *La compilation incrémentale — écrire un Makefile qui ne refait que le nécessaire, et comprendre ce que tous les outils de build font sous le capot.*

## Pourquoi c'est utile

Make a cinquante ans, et tu le croises encore partout : le noyau Linux, Git, et des milliers de projets où `make test` est la première commande à connaître. Son idée tient en une phrase : **un fichier se reconstruit s'il est plus vieux que ce dont il dépend**.

Hier, tu as codé un moteur de dépendances. Aujourd'hui, tu en utilises un. Webpack, Gradle ou Turborepo reposent sur la même idée.

Pas besoin de savoir écrire du C : le code est fourni, tu n'écris que le `Makefile`.

## Ce que tu dois faire

L'atelier a un petit programme en C, dans `src/`. Le `Makefile` de départ fonctionne, mais il recompile **tout** à chaque fois. Améliore-le dans `solutions/day-22/<ton-login>/Makefile`.

À la fin, voici ce que tu dois voir :

```console
$ make          # la première fois : quatre compilations, puis l'édition de liens
$ make          # rien n'a changé
make: Nothing to be done for `all'.
$ touch src/stock.c && make     # une seule compilation, puis l'édition de liens
$ touch src/jouet.h && make     # trois compilations : ceux qui utilisent jouet.h
```

## Les règles exactes

- `make`, sans rien d'autre, construit **`build/atelier`**.
- Chaque `.c` est compilé **à part** (`-c`) en un fichier objet, puis le tout est assemblé.
- Tout ce qui est fabriqué va dans `build/`. Rien d'autre n'apparaît ailleurs.
- Un deuxième `make` ne lance **aucune** compilation.
- Si un `.c` change, lui seul est recompilé.
- Si un `.h` change, seuls les `.c` qui l'incluent sont recompilés, **même à travers un autre `.h`**.
- Si un `.h` est supprimé parce que plus personne ne l'utilise, `make` marche toujours.
- Un nouveau fichier `.c` dans `src/` est pris en compte sans toucher au `Makefile`.
- `make CC=clang CFLAGS=-O0` change le compilateur et les options, pour toutes les compilations.
- `make test` construit si besoin, puis lance `build/atelier --test`. Il échoue si le programme échoue.
- `make clean` supprime `build/`, et peut être lancé deux fois de suite.
- Tout ça marche même s'il existe des fichiers nommés `all`, `test` ou `clean`.
- `make -j8` marche aussi.

## Pour commencer

```bash
mkdir -p solutions/day-22/<ton-login>
```

```bash
cp -R days/day-22/starter/. solutions/day-22/<ton-login>/
```

```bash
cd solutions/day-22/<ton-login> && make && ./build/atelier
```

Il te faut **GNU Make** (3.81 ou plus) et un compilateur C. Sur Mac : `xcode-select --install`. Sur Linux : le paquet `build-essential`. Sinon, passe par Docker.

## Comment c'est testé

Ton `Makefile` est copié dans un projet neuf, avec **nos** sources. Le compilateur est remplacé par un espion, qui note chaque appel avant de le passer au vrai.

| Test | Ce qui est vérifié |
|---|---|
| Construction | `build/atelier` existe et fonctionne. |
| Compilation séparée | Quatre appels avec `-c`, et rien hors de `build/`. |
| Deuxième `make` | Aucun appel au compilateur. |
| Un `.c` modifié | Lui seul est recompilé. |
| Un `.h` modifié | Exactement les bons fichiers, y compris à travers `stock.h`. |
| Un `.h` supprimé | `make` ne se bloque pas. |
| Un nouveau `.c` | Il est compilé et assemblé. |
| Variables | `CC` et `CFLAGS` donnés en ligne de commande. |
| `make test` | Avec `-j8`, sans rien de construit, puis avec un test qui échoue. |
| `make clean` | `build/` disparaît, les sources restent. |
| Noms piégés | Des fichiers `all`, `test` et `clean`. |
| Erreur | Du C invalide fait échouer `make`. |

## Tester

```bash
./scripts/check.sh 22 <ton-login>
```

## Indices (sans spoiler)

- **La tabulation :** chaque commande commence par une vraie tabulation. `missing separator` veut presque toujours dire que ton éditeur a mis des espaces.
- **Une règle pour tous :** `build/%.o: src/%.c` décrit tous les objets d'un coup. Dans la commande, `$<` est la source, `$@` la cible et `$^` toutes les dépendances.
- **La liste des fichiers :** `$(wildcard src/*.c)` les trouve, et `$(SOURCES:src/%.c=build/%.o)` transforme leurs noms.
- **Le dossier `build` :** sa date change à chaque fichier créé dedans. S'il est une dépendance normale, tout est toujours périmé. Cherche les dépendances « order-only », avec une barre `|`.
- **Les `.h` :** le compilateur sait mieux que toi qui inclut quoi. Regarde ses options `-MMD` et `-MP`, et la directive `-include`.
- **Des cibles qui ne sont pas des fichiers :** `.PHONY`.
- **`make -n`** affiche ce qui serait lancé, sans rien faire. `make -d` explique pourquoi.

## Pour aller plus loin (non testé)

- Change `CFLAGS` sans toucher aux sources : `make` ne recompile rien, alors qu'il devrait. Comment le corriger ?
- Ajoute une cible `help` qui liste les autres cibles avec leur description.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Makefile Tutorial](https://makefiletutorial.com/), en anglais, avec plein d'exemples courts
- [Le manuel de GNU Make](https://www.gnu.org/software/make/manual/make.html), en anglais
