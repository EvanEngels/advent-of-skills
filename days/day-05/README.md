# Jour 05 — La neige qui tombe

> **Techno :** Python · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *Python — simuler un monde en grille : listes de listes, parcours dans le bon ordre, gestion des bords, fonctions pures qui ne modifient pas leurs entrées.*

## Pourquoi c'est utile

Une grille qu'on fait évoluer étape par étape, c'est la base de beaucoup de choses : le jeu de la vie, les jeux vidéo en 2D (Tetris, Minecraft, les « falling sand games »), les simulations physiques, le traitement d'images. On y retrouve toujours les mêmes pièges : dans quel ordre mettre à jour les cases, que faire aux bords, et ne pas modifier les données qu'on est en train de lire. Ici, tu les rencontres tous les trois, et en prime tu vois le résultat **tomber dans ton terminal**.

## Ce que tu dois faire

Dans `solutions/day-05/<ton-login>/neige.py`, écris une fonction :

```python
def etape(grille: list[str]) -> list[str]:
```

La grille est une liste de lignes, toutes de la même longueur. Chaque case est :

| Caractère | Signification |
|---|---|
| `*` | un flocon |
| `#` | un obstacle (toit, branche, sol…) |
| `.` | du vide |

`etape` renvoie une **nouvelle** grille, après une étape de chute. **La grille reçue ne doit pas être modifiée.**

## Les règles d'une étape

Les flocons bougent **un par un**, dans cet ordre : de la **ligne du bas vers la ligne du haut**, et de **gauche à droite** dans une ligne. Chaque flocon voit la grille telle que les flocons précédents l'ont laissée.

Pour chaque flocon, on essaie dans l'ordre :

1. **la case juste en dessous** ;
2. sinon, **la case en bas à gauche** ;
3. sinon, **la case en bas à droite** ;
4. sinon, il ne bouge pas.

Le flocon va dans la première de ces cases qui existe et qui est **vide** (`.`). Il bouge **au plus d'une case** par étape.

- Un flocon sur la dernière ligne ne bouge plus : il est posé au sol.
- Les **bords bloquent** : une case hors de la grille n'est jamais libre. Un flocon ne passe jamais de l'autre côté.

Exemple, une étape :

```
avant      après
..*..      .....
..#..      .*#..
.....      .....
```

Le flocon est bloqué par l'obstacle en dessous : il glisse en bas à gauche.

## L'animation

Le dossier [`starter/`](starter) contient :

- `neige.py` : le squelette de ta fonction ;
- `anime.py` : l'animation, déjà écrite. Elle fait tomber de la neige sur un décor et appelle **ta** fonction `etape` à chaque image ;
- `scene.txt` : le décor, un sapin et une maison.

```bash
mkdir -p solutions/day-05/<ton-login>
```

```bash
cp days/day-05/starter/* solutions/day-05/<ton-login>/
```

```bash
cd solutions/day-05/<ton-login> && python3 anime.py
```

`Ctrl+C` pour arrêter. Tant que `etape` ne fait rien, les flocons restent collés en haut. Quand elle est juste, la neige s'accumule sur le toit, sur les branches du sapin et sur le banc.

Options : `--vitesse 20` (images par seconde), `--densite 0.2` (plus de neige), `--ascii` si ton terminal affiche mal les ❄. Tu peux aussi dessiner ton propre décor dans `scene.txt` : chaque lettre est un obstacle, et la lettre choisit sa couleur (`T` sapin, `M` maison, `B` bois, `J` lumières, `S` sol).

Il te faut Python 3.9 ou plus, sans aucune bibliothèque à installer.

## Comment c'est testé

| Test | Ce qui est vérifié |
|---|---|
| Chargement | `neige.py` se charge et définit `etape`. Une animation lancée au chargement fait échouer ce test : garde-la sous `if __name__ == '__main__':`. |
| Chute | Un flocon descend d'une case par étape, puis reste au sol. |
| Glissade | Bloqué dessous : en bas à gauche d'abord, sinon en bas à droite, sinon il reste. |
| Bords | Un flocon contre un bord ne passe jamais de l'autre côté. |
| Pile | Trois flocons empilés en l'air descendent tous d'une case en une étape. |
| Grille reçue | Après l'appel, la grille passée à `etape` est inchangée. |
| Grilles aléatoires | 3 grilles générées au hasard à chaque lancement, 60 étapes chacune, comparées case par case avec les règles. |

Quand un test échoue, la sortie affiche la grille obtenue et la grille attendue. Pour les grilles aléatoires, elle donne aussi la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 5 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Python 3 sur ta machine.

## Tester

```bash
./scripts/check.sh 5 <ton-login>
```

## Indices (sans spoiler)

- **Modifier une case :** en Python, une chaîne ne se modifie pas (`ligne[3] = '*'` lève une erreur). Transforme chaque ligne en liste de caractères, travaille dessus, puis recolle avec `''.join(...)`.
- **La grille reçue :** si tu modifies `grille` elle-même, ou les lignes qu'elle contient, l'appelant voit ses données changer sans le savoir. Fabrique ta propre copie au début.
- **L'ordre :** si tu parcours de haut en bas, un flocon qui vient de descendre peut être retrouvé à la ligne suivante… et redescendre. Le sens imposé par les règles évite ça.
- **La pile :** pourquoi les trois flocons descendent-ils tous ? Parce que celui du bas libère sa case *avant* qu'on regarde celui du dessus. Une version qui lit l'ancienne grille et écrit dans une autre n'a pas ce comportement : ce ne sont pas les règles du jour.
- **Les bords :** que vaut `ligne[-1]` en Python ? Un indice négatif ne lève pas d'erreur, il fait le tour. Vérifie tes bornes toi-même.

## Pour aller plus loin (non testé)

- Du **vent** : une option qui fait glisser les flocons d'abord du côté où il souffle.
- La neige qui **fond** : un flocon au sol a une chance sur 50 de disparaître à chaque étape.
- Une fonction `au_repos(grille)` qui dit si plus rien ne peut bouger, et le nombre d'étapes pour y arriver.
- Remplace la neige par du **sable** et de l'**eau** (l'eau glisse aussi sur les côtés) : tu viens d'écrire un *falling sand game*.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Python — listes](https://docs.python.org/fr/3/tutorial/datastructures.html), en français
- [Python — `range`](https://docs.python.org/fr/3/library/stdtypes.html#range), pour parcourir à l'envers
- [The Coding Train — Falling Sand](https://thecodingtrain.com/challenges/180-falling-sand), le même principe en vidéo
