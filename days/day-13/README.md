# Jour 13 — Les tests du lutin

> **Techno :** JavaScript · **Difficulté :** ⭐ · **Durée :** ~40 min
> **Skill à la clé :** *Écrire des tests unitaires qui protègent vraiment — `node:test` et `node:assert`, les cas limites, les erreurs attendues, et le test par mutation pour savoir si tes tests attrapent les bugs.*

## Pourquoi c'est utile

Des tests qui passent, c'est facile : il suffit de ne rien vérifier. La vraie question, c'est **est-ce que tes tests échoueraient si quelqu'un cassait le code ?** Un test qui vérifie `tarif(0.5)` ne verra jamais qu'un collègue a écrit `<` au lieu de `<=`, car le bug est à 1 kg pile.

Le **test par mutation** répond à cette question : on introduit volontairement de petits bugs dans le code (des « mutants »), et on regarde si les tests les attrapent. C'est ce que font des outils comme Stryker, et c'est exactement comme ça que ton travail est noté aujourd'hui. Pour une fois, ce n'est pas toi qui écris le code : c'est toi qui écris les tests.

## Ce que tu dois faire

Lutin Comptable a écrit `lutin.mjs`, le module qui calcule les frais d'envoi et range le courrier. Il marche. Ton travail : écrire `solutions/day-13/<ton-login>/lutin.test.mjs`, les tests de ce module, avec `node:test` et `node:assert`.

Tes tests doivent :

1. **passer** sur le vrai `lutin.mjs` ;
2. **échouer** sur chacune des 13 versions boguées que les tests du jour vont lui substituer.

Tu ne modifies pas `lutin.mjs` : les tests utilisent leur propre copie.

## Les règles du module

Tes tests vérifient ces règles, qui sont aussi écrites en commentaire dans `lutin.mjs`.

**`tarif(poids)`** : le prix d'envoi d'un paquet, en euros.

| Poids | Prix |
|---|---|
| jusqu'à 1 kg **compris** | 2 € |
| au-dessus de 1 kg, jusqu'à 5 kg **compris** | 5 € |
| au-dessus de 5 kg | 1,50 € par kilo **entamé** : 5,2 kg compte pour 6 kilos, soit 9 € |

Un poids qui n'est pas un **nombre fini strictement positif** lève une **`RangeError`** : `0`, `-2`, `NaN`, `Infinity`, ou une chaîne comme `'3'`.

**`estSage({ bonnesActions, betises })`** : `true` si l'enfant a fait **au moins autant** de bonnes actions que de bêtises.

**`trierLettres(lettres)`** : reçoit des lettres `{ prenom, ville }` et renvoie un **nouveau** tableau, trié par ville, puis par prénom dans une même ville, dans l'ordre alphabétique **français** (« Écosse » avant « Finlande »). Le tableau reçu **n'est pas modifié**.

**`compterCadeaux(lettres)`** : reçoit des lettres `{ cadeau }` et renvoie un objet `{ cadeau: nombre de demandes }`. Les noms ne tiennent compte **ni des majuscules ni des espaces autour** : « Vélo » et « vélo  » sont le même cadeau, compté sous le nom `vélo`. Une liste vide donne `{}`.

## Les règles de tes tests

- Un seul fichier, `lutin.test.mjs`, qui importe le module avec `import { … } from './lutin.mjs'`.
- Il n'importe que `node:test`, `node:assert` (ou `node:assert/strict`) et `./lutin.mjs`. Pas de `node:fs` ni de `process` : un test vérifie **ce que fait** le code, pas comment il est écrit.
- Il passe sur le vrai module en moins de 20 secondes.

## Pour commencer

Le dossier [`starter/`](starter) contient `lutin.mjs`, le module, et `lutin.test.mjs`, avec un premier test.

```bash
mkdir -p solutions/day-13/<ton-login>
```

```bash
cp days/day-13/starter/* solutions/day-13/<ton-login>/
```

```bash
cd solutions/day-13/<ton-login> && node --test
```

Il te faut **Node.js 22 ou plus**. Pour jouer au mutant toi-même, change un `<=` en `<` dans ta copie de `lutin.mjs`, relance `node --test`, et regarde si un de tes tests échoue. Remets le module comme avant ensuite.

## Comment c'est testé

| Test | Ce qui est vérifié |
|---|---|
| Vrai module | Tes tests passent sur `lutin.mjs` tel quel, et il y en a au moins un. |
| Imports | `lutin.test.mjs` n'importe que `node:test`, `node:assert` et `./lutin.mjs`. |
| 13 mutants | Pour chacun, `lutin.mjs` est remplacé par une version avec **un** petit bug, et au moins un de tes tests doit échouer. |

Chaque mutant porte le nom de la règle qu'il viole, par exemple `attrape le bug : 1 kg pile coûte 2 €`. Quand un mutant survit, la sortie montre la ligne modifiée dans le module :

```console
✖ attrape le bug : 1 kg pile coûte 2 €
  Tous tes tests passent encore sur ce module bogué. Il manque un test qui vérifie que 1 kg pile coûte 2 €.
  Le bug, dans lutin.mjs :
      - if (poids <= 1) return 2;
      + if (poids < 1) return 2;
```

Si tes tests échouent sur le vrai module, les mutants ne sont pas lancés : corrige d'abord le test qui attend autre chose que les règles.

## Tester

```bash
./scripts/check.sh 13 <ton-login>
```

## Indices (sans spoiler)

- **Les limites :** pour chaque règle avec « jusqu'à » ou « au moins », teste la valeur **pile** sur la limite, puis juste au-dessus. C'est là que se cachent les `<` à la place des `<=`.
- **Les erreurs :** `assert.throws(() => tarif(0), RangeError)` vérifie l'erreur **et son type**. Sans le deuxième argument, n'importe quelle erreur ferait l'affaire.
- **`assert.equal` ou `assert.deepEqual` :** le premier compare des valeurs simples, le second le contenu d'objets et de tableaux. Avec `node:assert/strict`, les deux sont stricts : `'5'` n'est pas `5`.
- **Un test de tri** n'attrape rien si les données sont déjà dans l'ordre. Mélange-les.
- **« Ne modifie pas le tableau reçu » :** garde une copie avant l'appel (`structuredClone`) et compare après.
- **Un test par règle**, avec un nom clair : quand il échouera, son nom dira ce qui est cassé.

## Pour aller plus loin (non testé)

- `node --test --experimental-test-coverage` affiche la couverture de tes tests. Atteins 100 %… puis constate qu'une couverture de 100 % n'attrape pas forcément tous les mutants.
- Essaie [Stryker](https://stryker-mutator.io/), le test par mutation pour JavaScript, sur un de tes projets.
- Écris le test d'une règle **avant** le code qui la fait passer : c'est le TDD.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [`node:test`](https://nodejs.org/api/test.html), le lanceur de tests intégré à Node.js
- [`node:assert`](https://nodejs.org/api/assert.html), dont `assert.throws` et `assert.deepEqual`
- [Test de mutation](https://fr.wikipedia.org/wiki/Test_de_mutation), sur Wikipédia
