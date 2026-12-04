# Jour 04 — Un wc de Noël en Go

> **Techno :** Go · **Difficulté :** ⭐ · **Durée :** ~30 min
> **Skill à la clé :** *Go — écrire et compiler une CLI : `package main`, options avec `flag`, lecture d'un fichier ou de l'entrée standard (`io.Reader`), sortie d'erreur et code de sortie.*

## Pourquoi c'est utile

Go est le langage des outils en ligne de commande et de l'infra : Docker, Kubernetes, Terraform, `gh`, Hugo… sont écrits en Go. Il compile en un seul binaire, sans dépendance, qui démarre instantanément. Ta première CLI en Go, c'est la porte d'entrée vers tout cet écosystème. Et `wc`, l'outil Unix qui compte les lignes, les mots et les octets, est le classique parfait : petit, mais plein de vrais pièges.

## Ce que tu dois faire

Dans `solutions/day-04/<ton-login>/`, écris un programme Go (`main.go`) qui se comporte comme ceci :

```
wc [-l] [-w] [-c] [fichier]
```

| Commande | Ce qui est affiché |
|---|---|
| `wc neige.txt` | `3 24 131 neige.txt` : lignes, mots, octets, puis le nom du fichier |
| `wc -l neige.txt` | `3 neige.txt` |
| `wc -c -l neige.txt` | `3 131 neige.txt` : **toujours dans l'ordre lignes, mots, octets**, quel que soit l'ordre des options |
| `cat neige.txt \| wc` | `3 24 131` : sans fichier, on lit l'**entrée standard**, et il n'y a pas de nom à afficher |
| `wc introuvable.txt` | un message sur la **sortie d'erreur** et un **code de sortie non nul** |

Ce qu'on compte, exactement comme le vrai `wc` :

- **Lignes** : le nombre de retours à la ligne (`\n`). Une dernière ligne sans `\n` à la fin n'est donc pas comptée.
- **Mots** : les suites de caractères séparées par des espaces, tabulations ou retours à la ligne.
- **Octets** : la taille en octets, pas le nombre de caractères. `é` fait 2 octets, `🎁` en fait 4.

Les nombres sont séparés par un espace. Les options sont toujours placées **avant** le fichier.

Un point de départ est fourni dans [`starter/`](starter) : un squelette de `main.go` et le fichier `neige.txt` du tableau. Seule la bibliothèque standard de Go est autorisée.

## Démarrer

Il te faut [Go](https://go.dev/dl/) 1.22 ou plus.

```bash
mkdir -p solutions/day-04/<ton-login>
```

```bash
cp days/day-04/starter/* solutions/day-04/<ton-login>/
```

```bash
cd solutions/day-04/<ton-login> && go mod init wc
```

`go mod init` crée le fichier `go.mod`, qui fait de ton dossier un module Go. Ensuite :

```bash
go run . neige.txt
```

```bash
go build . && ./wc -l neige.txt
```

`go run` compile et lance en une commande. `go build` produit un vrai binaire, nommé d'après ton module (`wc`), que tu peux copier n'importe où. Ne le commite pas : ta PR ne contient que tes fichiers `.go` et `go.mod`.

## Comment c'est testé

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `go build` passe. Les tests utilisent leur propre `go.mod` : ta version de Go n'a pas d'importance. |
| Sans option | Lignes, mots et octets de 3 textes. |
| Options | `-l`, `-w`, `-c`, seuls puis combinés dans tous les ordres. |
| Entrée standard | Le texte arrive par un pipe, sans fichier. |
| Cas limites | Fichier vide, dernière ligne sans `\n`, lignes vides, fichier qui ne contient que des espaces. |
| Ligne géante | Une seule ligne de 200 Ko. |
| Fichier introuvable | Message sur la sortie d'erreur, code de sortie non nul, et pas de `panic`. |

Les textes sont **générés au hasard à chaque lancement**, avec des accents, des emojis, des tabulations et des lignes vides. Écrire les nombres en dur ne passe donc pas. Si un test échoue sur un texte aléatoire, la sortie donne sa **graine** pour rejouer exactement le même texte :

```bash
SEED=123456 ./scripts/check.sh 4 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Go installé sur ta machine.

## Tester

```bash
./scripts/check.sh 4 <ton-login>
```

## Indices (sans spoiler)

- **Les options :** le package [`flag`](https://pkg.go.dev/flag) déclare `-l`, `-w` et `-c` en une ligne chacune. Après `flag.Parse()`, ce qui reste (le fichier) est dans `flag.Args()`.
- **Fichier ou entrée standard :** `os.Stdin` et un fichier ouvert avec `os.Open` ont un point commun. Regarde l'interface `io.Reader` : une fois que tu as l'un ou l'autre, le reste du programme n'a pas besoin de savoir lequel c'est.
- **Octets ou caractères :** en Go, `len()` sur une chaîne ou un `[]byte` donne des octets. Le package `unicode/utf8` compte autre chose.
- **Les mots :** pas besoin de couper toi-même sur les espaces. Le package `strings` (ou `bytes`) a une fonction pour ça.
- **La ligne géante :** `bufio.Scanner` est pratique, mais lis bien sa doc. Que se passe-t-il quand une ligne dépasse sa taille maximale ? Et as-tu besoin de lire ligne par ligne ?
- **Les erreurs :** un message pour l'humain sur `os.Stderr`, et `os.Exit` avec un code non nul pour les scripts. Un `panic` n'est pas un message d'erreur.

## Pour aller plus loin (non testé)

- Plusieurs fichiers d'un coup, avec une ligne `total`, comme le vrai `wc`.
- L'option `-m` pour compter les caractères au lieu des octets.
- Lire par morceaux avec un `bufio.Reader` au lieu de tout charger en mémoire, puis comparer avec `/usr/bin/time -l` sur un fichier de 1 Go.
- Compiler pour Linux depuis ton Mac : `GOOS=linux GOARCH=amd64 go build`. Un seul binaire, aucune dépendance.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [A Tour of Go](https://go.dev/tour/), le tutoriel officiel et interactif
- [Go by Example — Command-Line Flags](https://gobyexample.com/command-line-flags)
- [Go by Example — Reading Files](https://gobyexample.com/reading-files)
- [Package `io`](https://pkg.go.dev/io) et [package `bufio`](https://pkg.go.dev/bufio)
