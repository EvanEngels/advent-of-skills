# Jour 09 — Le tri postal du Pôle Nord

> **Techno :** Regex (JavaScript) · **Difficulté :** ⭐ · **Durée :** ~30 min
> **Skill à la clé :** *Expressions régulières — ancres `^` et `$`, classes de caractères, quantificateurs, alternatives et groupes, groupes nommés, drapeaux `g`, `i` et `u`.*

## Pourquoi c'est utile

Une expression régulière, c'est la façon la plus courte de dire « une chaîne qui ressemble à ça ». On en écrit pour valider un formulaire, chercher dans un log, renommer cent fichiers d'un coup dans l'éditeur, filtrer avec `grep`, découper une donnée. La syntaxe est presque la même en JavaScript, Python, Go, Java, dans VS Code et en ligne de commande : ce que tu apprends aujourd'hui sert partout.

Elles ont aussi leurs pièges classiques : oublier les ancres, mal grouper une alternative, oublier un drapeau. Aujourd'hui, tu les rencontres tous.

## Ce que tu dois faire

Le bureau de poste du Pôle Nord trie des millions de lettres, et il a besoin de toi pour vérifier les champs. Dans `solutions/day-09/<ton-login>/regex.mjs`, exporte six expressions régulières :

```js
export const CODE_POSTAL = /…/
export const HEURE = /…/
export const PLAQUE = /…/
export const COULEUR = /…/
export const DATE = /…/
export const HASHTAG = /…/g
```

## Les règles exactes

Les cinq premières **valident une chaîne entière** : `CODE_POSTAL.test('75001')` renvoie `true`, et `CODE_POSTAL.test('x75001')` renvoie `false`. Rien avant, rien après, même pas un espace.

| Expression | Accepte | Exemples acceptés | Exemples refusés |
|---|---|---|---|
| `CODE_POSTAL` | Exactement 5 chiffres, qui ne commencent pas par `00`. | `75001`, `01000`, `97400` | `00123`, `7500`, `750012`, `2A004`, `75 001` |
| `HEURE` | Une heure de `00:00` à `23:59`, toujours deux chiffres de chaque côté du `:`. | `00:00`, `09:30`, `23:59` | `24:00`, `29:15`, `23:60`, `9:30`, `09h30` |
| `PLAQUE` | Une plaque d'immatriculation : 2 lettres, `-`, 3 chiffres, `-`, 2 lettres. Les lettres sont des **majuscules**, sauf `I`, `O` et `U` (interdites, on les confond avec `1`, `0` et `V`). | `AB-123-CD`, `ZZ-999-ZZ` | `IB-123-CD`, `AB-123-CO`, `ab-123-cd`, `AB123CD`, `AB-12-CD` |
| `COULEUR` | Une couleur CSS : `#` suivi d'exactement **3 ou 6** chiffres hexadécimaux (`0`-`9`, `a`-`f`), en **majuscules ou minuscules**. | `#fff`, `#C0FFEE`, `#1a2B3c` | `fff`, `#ffff`, `#fffff`, `#ggg`, `#fffx` |
| `DATE` | Une date `JJ/MM/AAAA` : jour de `01` à `31`, mois de `01` à `12`, année en 4 chiffres. On ne vérifie pas la longueur des mois : `30/02/2026` est accepté. | `24/12/2026`, `01/01/2000` | `32/12/2026`, `00/12/2026`, `12/13/2026`, `1/12/2026`, `01-12-2026`, `01/12/26` |

**`DATE` a trois groupes nommés**, `jour`, `mois` et `annee` (sans accent) :

```js
DATE.exec('24/12/2026').groups   // { jour: '24', mois: '12', annee: '2026' }
```

**`HASHTAG` trouve tous les hashtags d'un texte**, avec `texte.match(HASHTAG)`. Un hashtag, c'est un `#` suivi d'au moins un caractère parmi les **lettres** (accents compris : `é`, `ç`, `œ`, `É`…), les **chiffres** et `_`. Il s'arrête au premier caractère qui n'en fait pas partie.

```js
'Joyeux #Noël à tous ! #fêtes_2026'.match(HASHTAG)    // ['#Noël', '#fêtes_2026']
'Un #sapin🎄 et un # tout seul'.match(HASHTAG)         // ['#sapin']
'Aucun hashtag ici'.match(HASHTAG)                     // null
```

## Pour commencer

Le dossier [`starter/`](starter) contient `regex.mjs`, avec les six exports à remplir, et `essai.mjs`, qui affiche ce que tes expressions acceptent sur quelques exemples.

```bash
mkdir -p solutions/day-09/<ton-login>
```

```bash
cp days/day-09/starter/* solutions/day-09/<ton-login>/
```

```bash
cd solutions/day-09/<ton-login> && node essai.mjs
```

Pour mettre au point une expression, [regex101](https://regex101.com/) (choisis la saveur *ECMAScript (JavaScript)*) montre ce qui correspond, caractère par caractère, et explique chaque morceau.

## Comment c'est testé

| Test | Ce qui est vérifié |
|---|---|
| Chargement | `regex.mjs` se charge sans erreur. |
| `CODE_POSTAL`, `HEURE`, `PLAQUE`, `COULEUR` | Une quinzaine de chaînes chacune, acceptées ou refusées, dont les exemples ci-dessus. |
| `DATE` | Pareil, plus les trois groupes nommés sur chaque date acceptée. |
| `HASHTAG` | La liste exacte des hashtags de quelques textes : accents, chiffres, `_`, emojis, un `#` seul, une URL. |
| Chaînes aléatoires | 300 chaînes générées au hasard pour chaque expression, comparées avec la réponse attendue. |

Les tests appellent `.test()` et `.exec()` en remettant `lastIndex` à zéro à chaque fois, et `texte.match()` pour `HASHTAG`. Quand un test échoue, la sortie montre la chaîne et ce que ton expression a répondu. Pour les chaînes aléatoires, elle donne aussi la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 9 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Node.js sur ta machine.

## Tester

```bash
./scripts/check.sh 9 <ton-login>
```

## Indices (sans spoiler)

- **Les ancres :** sans `^` au début et `$` à la fin, `/\d{5}/` trouve 5 chiffres **quelque part** dans `x750012`. Une validation a besoin des deux.
- **L'alternative :** `|` coupe toute l'expression en deux, pas seulement ce qui l'entoure. `/^ab|cd$/` veut dire « commence par `ab` » **ou** « finit par `cd` ». Mets l'alternative entre parenthèses.
- **Les heures et les jours** ne se décrivent pas avec un seul intervalle : `[0-2]\d` accepte `29`. Découpe en cas : de `00` à `19`, puis de `20` à `23`.
- **Pas `00` au début :** soit tu découpes en cas, soit tu regardes du côté de `(?!…)`, qui vérifie que quelque chose **ne suit pas**, sans rien consommer.
- **Une classe sans certaines lettres :** `[A-Z]` contient `I`, `O` et `U`. Une classe peut enchaîner plusieurs intervalles : `[A-CX-Z]`.
- **Les groupes nommés** s'écrivent `(?<nom>…)`, et se lisent dans `.groups.nom`.
- **Les drapeaux** se mettent après le dernier `/` : `i` ignore la casse, `g` trouve **toutes** les correspondances au lieu de la première, `u` active Unicode. `\w` ne connaît que les lettres sans accent ; avec `u`, `\p{L}` veut dire « n'importe quelle lettre ».

## Pour aller plus loin (non testé)

- Une expression pour les numéros de téléphone français : `06 12 34 56 78`, `+33 6 12 34 56 78`, `0612345678`.
- Utilise `replace` avec ta regex `DATE` pour passer de `24/12/2026` à `2026-12-24` en une ligne, grâce à `$<annee>`.
- Les mêmes expressions dans `grep -E` ou en Python : qu'est-ce qui change ?

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [MDN — Expressions rationnelles](https://developer.mozilla.org/fr/docs/Web/JavaScript/Guide/Regular_expressions), le guide complet, en français
- [MDN — Groupes et références arrière](https://developer.mozilla.org/fr/docs/Web/JavaScript/Guide/Regular_expressions/Groups_and_backreferences), pour les groupes nommés
- [regex101](https://regex101.com/), pour tester et comprendre une expression
