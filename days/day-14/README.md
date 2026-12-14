# Jour 14 — La calculette du Père Noël

> **Techno :** Python · **Difficulté :** ⭐⭐ · **Durée :** ~1 h 15
> **Skill à la clé :** *Écrire un analyseur — découper un texte en jetons, puis le lire avec un parseur à descente récursive qui respecte les priorités, et signaler les erreurs à la bonne position.*

## Pourquoi c'est utile

Ton tableur, ton moteur de recherche, ton compilateur, le JSON que reçoit ton API : tous commencent par **lire du texte** et le transformer en quelque chose de structuré. La méthode est presque toujours la même. On découpe le texte en jetons (le *lexer*), puis on les assemble selon une grammaire (le *parser*).

La calculette est l'exercice idéal pour l'apprendre : assez petite pour tenir en 150 lignes, assez piégeuse pour t'apprendre les priorités, l'associativité et les messages d'erreur utiles. Et `eval` est interdit : c'est toi qui lis l'expression.

## Ce que tu dois faire

Dans `solutions/day-14/<ton-login>/calculette.py`, écris :

```python
class ErreurCalcul(Exception):   # avec un attribut position
    ...

def calcule(expression, variables=None):
    ...
```

- `calcule("2 * (3 + 4) ^ 2")` renvoie `98`.
- `calcule("prix * quantite", {"prix": 2.5, "quantite": 4})` renvoie `10.0`.
- `calcule("2 * (3 + 4")` lève une `ErreurCalcul` dont l'attribut **`position`** vaut `10`, l'endroit où la `)` manque.

Le starter contient déjà `ErreurCalcul` et un petit programme pour essayer en ligne de commande :

```console
$ python3 calculette.py "2 * (3 + 4) ^ 2"
98
$ python3 calculette.py "2 * (3 + 4"
2 * (3 + 4
          ^ il manque une « ) »
```

## Les règles exactes

**Ce que la calculette sait lire**

- Des **nombres** : des entiers (`42`) ou des décimaux avec un point et au moins un chiffre de chaque côté (`2.5`, `0.75`).
- Des **variables** : un nom qui commence par une lettre (accents compris) ou `_`, suivi de lettres, de chiffres ou de `_` (`rennes`, `épaisseur`, `x_2`). Leur valeur est dans le dictionnaire `variables`.
- Les opérateurs `+`, `-`, `*`, `/` et `^` (puissance), et les parenthèses.
- Le **moins devant** un nombre, une variable ou une parenthèse : `-3`, `--3`, `2 * -3`, `-(2 + 3)`. Il n'y a pas de plus devant : `+3` est une erreur.
- Des espaces n'importe où entre les éléments, ou aucun.

**Les priorités**, de la plus forte à la plus faible :

| Priorité | Opérateur | À priorité égale |
|---|---|---|
| 1 | `^` | de **droite à gauche** : `2 ^ 3 ^ 2` = `2 ^ 9` = `512` |
| 2 | `-` devant | `-2 ^ 2` = `-(2 ^ 2)` = `-4`, et `2 ^ -1` = `0.5` |
| 3 | `*` et `/` | de **gauche à droite** : `100 / 10 / 5` = `2` |
| 4 | `+` et `-` | de **gauche à droite** : `10 - 4 - 3` = `3` |

`/` est la vraie division : `7 / 2` = `3.5`. Le résultat est un `int` ou un `float`, peu importe lequel tant que la valeur est juste.

**Les erreurs** : toute expression invalide lève une `ErreurCalcul`, et jamais une autre exception (`ZeroDivisionError`, `KeyError`, `IndexError`…). Son attribut `position` est l'indice du caractère qui pose problème dans le texte, en comptant à partir de 0 :

| Expression | `position` | Pourquoi |
|---|---|---|
| `2 # 3` | 2 | un caractère inconnu |
| `2 * * 3` | 4 | le deuxième `*`, là où on attendait un nombre |
| `2 + 3)` | 5 | une `)` en trop |
| `2 3` | 2 | un nombre qui ne suit pas un opérateur |
| `2 +` et `(2 + 3` | 3 et 6 | l'expression s'arrête trop tôt : la position est la **fin du texte** (sa longueur) |
| `lutins + 1` | 0 | une variable absente du dictionnaire |
| `1 / (2 - 2)` | 2 | une division par zéro : la position du `/` |

Une expression vide (`""` ou que des espaces) s'arrête aussi trop tôt : `position` est sa longueur.

**Sans `eval`** : pas de `eval`, `exec`, `compile`, ni de module qui lit l'expression à ta place (`ast`, `sympy`…).

## Pour commencer

```bash
mkdir -p solutions/day-14/<ton-login>
```

```bash
cp days/day-14/starter/* solutions/day-14/<ton-login>/
```

```bash
cd solutions/day-14/<ton-login> && python3 calculette.py "1 + 2 * 3"
```

Il te faut **Python 3.10 ou plus**.

## Comment c'est testé

Les tests importent ton `calculette.py` et appellent `calcule` directement.

| Test | Ce qui est vérifié |
|---|---|
| Import | `calcule` et `ErreurCalcul` (qui hérite d'`Exception`) existent. |
| Sans eval | Ni `eval`, ni `exec`, ni `compile`, ni import d'`ast`, `importlib`, `sympy`, `numpy`… |
| Nombres | Entiers, décimaux, les quatre opérations, avec ou sans espaces. |
| Priorités | `*` et `/` avant `+` et `-`, de gauche à droite à priorité égale. |
| Parenthèses | Dont 100 parenthèses imbriquées. |
| Moins devant | `-3`, `--3`, `2 * -3`, `-(2 + 3)`, `4 - -1`… |
| Puissance | Prioritaire, de droite à gauche, et `-2 ^ 2` = `-4`. |
| Variables | Des noms avec accents et `_`, avec les priorités. |
| Erreurs | 17 expressions invalides : une `ErreurCalcul` avec un message, et la bonne `position`. |
| Aléatoire | 300 expressions générées au hasard, comparées au résultat attendu. |
| 10 000 termes | `1 - 2 + 3 + 4 - …` sur 10 000 termes, en moins de 5 s. |

Quand un résultat est faux, la sortie montre l'expression, ce que tu as renvoyé, et pour les expressions aléatoires **comment elle doit se lire**, toutes parenthèses ajoutées :

```console
calcule('2 - 3 ^ 2 * 4') donne 4, il fallait -34
    lue comme : (2 - ((3 ^ 2) * 4))
```

Pour rejouer les mêmes expressions aléatoires :

```bash
SEED=123456 ./scripts/check.sh 14 <ton-login> --native
```

## Tester

```bash
./scripts/check.sh 14 <ton-login>
```

## Indices (sans spoiler)

- **Deux étapes.** D'abord `decoupe(texte)` : une liste de jetons, chacun avec son type, sa valeur et sa position, par exemple `('nombre', 2.5, 4)`. Termine la liste par un jeton « fin » dont la position est la longueur du texte : les erreurs de fin d'expression deviennent faciles.
- **Une fonction par niveau de priorité.** Le parseur à descente récursive suit une grammaire, du niveau le plus faible au plus fort :

  ```text
  expression := terme (('+' | '-') terme)*
  terme      := ...
  ...
  atome      := nombre | variable | '(' expression ')'
  ```

  Chaque niveau appelle le niveau du dessous. Complète la grammaire avec le tableau des priorités avant de coder.
- **Gauche à droite :** `(…)*` dans la grammaire, c'est une **boucle** `while`, qui accumule le résultat. Un appel récursif à droite (`expression := terme '+' expression`) calcule `10 - 4 - 3` comme `10 - (4 - 3)`… et explose sur 10 000 termes.
- **Droite à gauche :** pour la puissance, au contraire, la récursion à droite donne le bon sens.
- **Le moins devant** se place entre la puissance et la multiplication : relis les deux lignes du milieu du tableau.
- **Ne pas tout lire :** après l'expression, il doit rester le jeton « fin ». Sinon, `2 + 3)` renverrait `5`.
- **Les chiffres :** `'²'.isdigit()` vaut `True`. Compare plutôt avec `'0123456789'`.

## Pour aller plus loin (non testé)

- Ajoute des fonctions : `max(3, 7)`, `racine(16)`. C'est un nouveau type d'atome.
- Au lieu de calculer tout de suite, construis un **arbre** (une classe par opération), et calcule-le ensuite : c'est ce que font les compilateurs.
- Lis la page sur l'**algorithme de la gare de triage** (*shunting-yard*), l'autre grande méthode pour lire une expression avec des priorités.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Recursive descent parser](https://en.wikipedia.org/wiki/Recursive_descent_parser), sur Wikipédia, en anglais, avec une grammaire et son code
- [Crafting Interpreters — Parsing Expressions](https://craftinginterpreters.com/parsing-expressions.html), le chapitre qui explique tout, en anglais
- [Les exceptions en Python](https://docs.python.org/fr/3/tutorial/errors.html), dont les exceptions personnalisées
