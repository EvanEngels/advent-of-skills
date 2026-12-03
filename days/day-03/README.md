# Jour 03 — Le SQL du leaderboard

> **Techno :** SQL (SQLite) · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *SQL — jointures (`INNER` / `LEFT`), agrégats, `GROUP BY`, sous-requêtes et CTE, fonctions de fenêtrage (`ROW_NUMBER`, `RANK`).*

## Pourquoi c'est utile

Les ORM écrivent le SQL à ta place, jusqu'au jour où une page met 8 secondes à charger, où un rapport « oublie » les clients sans commande ou où le classement affiche deux premiers. Savoir écrire et lire une requête à la main, c'est comprendre ce que ta base fait vraiment. Et c'est une question qui tombe dans quasiment tous les entretiens techniques.

## La base

Une petite base qui ressemble à celle de l'Advent of Skills :

```
players      (id, login, joined_at)
days         (day, title, level)            -- level : 1, 2 ou 3
submissions  (id, player_id, day, merged_at) -- une ligne par quête validée
```

- Les dates sont du texte au format `YYYY-MM-DD HH:MM:SS`. Comparer ces textes revient à comparer les dates.
- Un joueur ne valide un jour qu'une seule fois.
- L'XP d'une quête dépend du niveau du jour : **100** (niveau 1), **150** (niveau 2), **200** (niveau 3).

La base d'exemple est dans [`check/advent.sql`](check/advent.sql). Pour la charger :

```bash
sqlite3 advent.db < days/day-03/check/advent.sql
```

```bash
sqlite3 -header -column advent.db < solutions/day-03/<ton-login>/q1.sql
```

`sqlite3` est déjà installé sur macOS et sur la plupart des distributions Linux. Sinon, n'importe quel client SQLite fait l'affaire, par exemple [DB Browser for SQLite](https://sqlitebrowser.org/).

## Ce que tu dois faire

Dans `solutions/day-03/<ton-login>/`, écris **5 fichiers, `q1.sql` à `q5.sql`**. Chacun contient **une seule requête `SELECT`** (un `WITH … SELECT` compte comme une requête). Les colonnes doivent porter **exactement** ces noms et être dans cet ordre, et les lignes doivent être dans l'ordre demandé.

| Fichier | Ce que la requête renvoie | Colonnes | Ordre des lignes |
|---|---|---|---|
| `q1.sql` | Les joueurs qui ont validé le **jour 1**, par ordre d'arrivée. | `login`, `merged_at` | `merged_at` croissant ; à égalité, `login` alphabétique |
| `q2.sql` | Le nombre de validations de **chaque jour de la table `days`**, y compris ceux que personne n'a validés (`0`). | `day`, `title`, `solves` | `day` croissant |
| `q3.sql` | L'XP totale de **chaque joueur**, y compris ceux qui n'ont rien validé (`0`, pas `NULL`). | `login`, `xp` | `xp` décroissant ; à égalité, `login` alphabétique |
| `q4.sql` | Le **First Blood** de chaque jour : le premier joueur à l'avoir validé. Seulement les jours qui ont au moins une validation. | `day`, `login`, `merged_at` | `day` croissant |
| `q5.sql` | Le **classement** des joueurs qui ont validé au moins une quête, avec leur rang. | `rank`, `login`, `xp`, `solves` | `rank` croissant ; à égalité, `login` alphabétique |

Règles d'égalité :

- **q4** : si deux joueurs ont validé à la même seconde, le First Blood revient au `login` alphabétiquement premier.
- **q5** : des joueurs à égalité d'XP ont le **même rang**, et le rang suivant saute d'autant. Trois joueurs à 500, 500 et 300 ont les rangs `1`, `1`, `3` (et non `1`, `1`, `2`).

Exemple, `q1.sql` sur la base d'exemple :

```
login        merged_at
-----------  -------------------
bold-fox93   2026-12-01 05:00:58
cozy-koi37   2026-12-01 05:00:58
proud-fox72  2026-12-01 14:20:30
…
```

## Comment c'est testé

Chaque requête tourne sur la base d'exemple, **puis sur 3 bases générées au hasard à chaque lancement**. Elles contiennent d'autres joueurs, d'autres jours et d'autres dates, avec à chaque fois des égalités, des jours sans validation et des joueurs sans validation. Recopier les résultats de l'exemple ne passe donc pas : la requête doit être juste dans tous les cas.

La base est en lecture seule et chaque requête a 5 secondes maximum.

Quand un test échoue sur une base aléatoire, la sortie donne sa **graine**. Pour rejouer exactement les mêmes bases :

```bash
SEED=123456 ./scripts/check.sh 3 <ton-login>
```

En mode Docker, la variable n'est pas transmise au conteneur : ajoute `--native` (il faut alors Python 3).

## Tester

```bash
./scripts/check.sh 3 <ton-login>
```

## Indices (sans spoiler)

- **q2 / q3 :** un jour sans validation n'a aucune ligne dans `submissions`. Quelle jointure garde quand même la ligne de gauche ? Et que compte `COUNT(*)` sur cette ligne ?
- **q3 :** `SUM` d'aucune valeur, ce n'est pas `0`.
- **q4 :** « le premier de chaque groupe » est un grand classique. Il y a au moins deux façons de faire : une sous-requête corrélée, ou une fonction de fenêtrage avec `PARTITION BY`.
- **q5 :** SQLite a trois fonctions de rang. Lis bien ce qui les distingue.

## Pour aller plus loin (non testé)

- `EXPLAIN QUERY PLAN` sur q4 : la base parcourt-elle toute la table ? Quel index l'aiderait ?
- Ajoute le bonus First Blood (+50 XP) dans le classement de q5.
- Réécris q4 sans fonction de fenêtrage, puis compare la lisibilité.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [SQLite — `SELECT`](https://www.sqlite.org/lang_select.html)
- [SQLite — fonctions de fenêtrage](https://www.sqlite.org/windowfunctions.html)
- [SQLite — fonctions d'agrégat](https://www.sqlite.org/lang_aggfunc.html)
- [Use The Index, Luke](https://use-the-index-luke.com/fr), le guide de référence sur les index
