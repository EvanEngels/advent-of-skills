# Jour 08 — Les commandes de l'atelier

> **Techno :** TypeScript · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *TypeScript — modéliser des données avec des types précis (union discriminée, type générique), et valider une donnée inconnue (`unknown`) sans `any` ni `as`, avec du narrowing.*

## Pourquoi c'est utile

TypeScript ne vérifie rien à l'exécution. Quand une donnée arrive d'ailleurs (une API, un formulaire, un fichier JSON, `localStorage`), son type n'est qu'une promesse : `JSON.parse` renvoie `any`, et un `as Commande` fait taire le compilateur sans rien vérifier. Le jour où la donnée ne ressemble pas à ce qu'on attendait, le bug apparaît trois fonctions plus loin.

La bonne méthode : recevoir `unknown`, vérifier chaque champ, et laisser le compilateur **prouver** que la valeur construite a le bon type. C'est ce que font Zod ou Valibot pour toi. Aujourd'hui tu l'écris à la main, pour comprendre ce qu'ils font et savoir écrire des types qui empêchent les erreurs.

## Ce que tu dois faire

L'atelier reçoit les commandes de jouets en JSON. Dans `solutions/day-08/<ton-login>/commande.ts`, exporte quatre types et une fonction :

```ts
export type Jouet = …
export type Livraison = …
export type Commande = …
export type Resultat<T> = …

export function lireCommande(donnees: unknown): Resultat<Commande>
```

### Les types

| Type | Ce qu'il décrit |
|---|---|
| `Jouet` | `nom` (texte) et `quantite` (nombre). |
| `Livraison` | **Une union discriminée** par le champ `mode`, avec trois formes : `{ mode: 'traineau', adresse }`, `{ mode: 'cheminee', adresse, etage }` et `{ mode: 'retrait', atelier }`. `adresse` est un texte, `etage` un nombre, `atelier` vaut `'nord'` ou `'sud'`, rien d'autre. Chaque forme n'a **que** ses champs : un traîneau n'a pas d'étage, un retrait n'a pas d'adresse. |
| `Commande` | `id` (texte), `enfant` (texte), `jouets` (liste de `Jouet`), `livraison` (`Livraison`). |
| `Resultat<T>` | **Soit** `{ ok: true, valeur }` où `valeur` est de type `T`, **soit** `{ ok: false, erreurs }` où `erreurs` est une liste de textes. Jamais les deux. |

Les types doivent être **précis** : une `Livraison` en mode `retrait` avec `atelier: 'est'`, ou un `Resultat` avec `ok: true` et des `erreurs`, ne doivent pas compiler.

### La fonction

`lireCommande` reçoit n'importe quoi et renvoie un `Resultat<Commande>`. Une commande est **valide** si :

- c'est un objet (pas `null`, pas un tableau) ;
- `id` et `enfant` sont des textes **non vides** ;
- `jouets` est une liste **non vide**, et chaque jouet est un objet avec un `nom` texte non vide et une `quantite` **entière de 1 à 99** ;
- `livraison` est un objet avec un `mode` connu et les champs de ce mode : `adresse` texte non vide, `etage` **entier positif ou nul**, `atelier` `'nord'` ou `'sud'`.

**Si elle est valide**, `lireCommande` renvoie `{ ok: true, valeur }`. La valeur ne contient **que** les champs des types : un champ en trop dans la donnée (`note`, `couleur`, un `etage` sur un traîneau…) n'est pas recopié.

**Sinon**, elle renvoie `{ ok: false, erreurs }`, avec **toutes** les erreurs d'un coup, pas seulement la première :

- **une erreur par champ invalide** : `id`, `enfant`, `livraison` ;
- pour les jouets : **une** erreur `jouets` si ce n'est pas une liste non vide, sinon **une erreur par jouet invalide**, `jouets[0]`, `jouets[2]`… (l'index part de 0) ;
- **chaque message commence par le chemin du champ**, la suite est libre : `"jouets[2] : la quantité doit être un entier de 1 à 99"` ;
- si la donnée n'est pas un objet : **une seule** erreur, au texte libre.

`lireCommande` ne lève jamais d'exception : une donnée invalide, c'est un `{ ok: false }`.

Exemple :

```ts
lireCommande(JSON.parse('{"id": "C-2", "enfant": "Hugo", "note": "sage", "jouets": [{"nom": "luge", "quantite": 1}], "livraison": {"mode": "cheminee", "adresse": "2 allée des Rennes", "etage": 4}}'))
// { ok: true, valeur: { id: 'C-2', enfant: 'Hugo', jouets: [{ nom: 'luge', quantite: 1 }],
//                       livraison: { mode: 'cheminee', adresse: '2 allée des Rennes', etage: 4 } } }

lireCommande(JSON.parse('{"id": "", "enfant": "Noé", "jouets": [{"nom": "vélo", "quantite": 0}], "livraison": {"mode": "avion"}}'))
// { ok: false, erreurs: ['id : …', 'jouets[0] : …', 'livraison : …'] }
```

### La règle du jour : pas de triche

Dans `commande.ts`, **pas de `any`, pas de `as`** (sauf `as const`), **pas de `@ts-ignore`**, `@ts-expect-error` ni `@ts-nocheck`. Le test cherche ces mots dans ton code, en dehors des commentaires et des chaînes : n'utilise pas non plus `as` pour renommer un import. Tout doit passer par des vérifications (`typeof`, `Array.isArray`, `===`, `in`…) que le compilateur comprend.

## Pour commencer

Le dossier [`starter/`](starter) contient :

- `commande.ts` : le squelette, qui compile déjà ;
- `essai.ts` : quelques commandes JSON passées à **ta** fonction, pour essayer à la main ;
- `package.json` et `tsconfig.json` : TypeScript 7.0.2 en mode strict.

```bash
mkdir -p solutions/day-08/<ton-login>
```

```bash
cp days/day-08/starter/* solutions/day-08/<ton-login>/
```

```bash
cd solutions/day-08/<ton-login> && npm install
```

Puis, autant de fois que tu veux :

```bash
npm run check
```

```bash
npm run essai
```

`npm run check` lance le compilateur (aucune erreur = rien ne s'affiche). `npm run essai` exécute `essai.ts` directement : Node 22.18 ou plus sait lancer du TypeScript sans compilation. `node_modules/` est ignoré par Git : ne le commite pas.

## Comment c'est testé

Seul `commande.ts` est testé, avec TypeScript 7.0.2 (`--strict`) et Node 22.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `commande.ts` compile sans erreur en mode strict. |
| Pas de triche | Ni `any`, ni `as`, ni `@ts-ignore` / `@ts-expect-error` / `@ts-nocheck`. |
| `Jouet` et `Commande` | De petits fichiers TypeScript utilisent tes types : ce qui est correct doit compiler, ce qui est faux (une quantité en texte, une commande sans livraison…) doit être refusé. |
| `Livraison` | Un `switch` sur `mode` donne accès aux bons champs dans chaque cas, avec un cas `default` de type `never`. Un mode inconnu, un atelier `'est'`, un traîneau avec un atelier sont refusés. |
| `Resultat<T>` | Après `if (r.ok)`, seule `valeur` existe ; sinon, seule `erreurs`. `lireCommande` accepte n'importe quelle donnée. |
| Commandes valides | Chaque mode, les bornes (quantité 1 et 99, étage 0), et les champs en trop, qui disparaissent. |
| Champs invalides | Une trentaine de commandes avec un seul défaut chacune : refusées, avec une erreur qui commence par le bon chemin. |
| Toutes les erreurs | Plusieurs champs invalides à la fois, et des données qui ne sont pas des objets (`null`, `42`, `[]`…). |
| Commandes aléatoires | 58 commandes générées au hasard à chaque lancement, valides ou avec un à quatre défauts. |

Quand un test de type échoue, la sortie dit ce que ton type **accepte** alors qu'il devrait le refuser, ou **refuse** alors qu'il devrait l'accepter, avec la ligne concernée. Pour les commandes aléatoires, elle donne la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 8 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Node.js sur ta machine. Les tests téléchargent TypeScript à chaque lancement (quelques secondes).

## Tester

```bash
./scripts/check.sh 8 <ton-login>
```

## Indices (sans spoiler)

- **`unknown` ne se lit pas directement.** `donnees.id` ne compile pas tant que tu n'as pas prouvé que `donnees` est un objet. Une fonction qui renvoie `v is Record<string, unknown>` (un *type predicate*) fait la preuve une fois pour toutes.
- **`typeof null === 'object'`**, et un tableau aussi est un `object`. Pense aux deux.
- **Le narrowing suit tes `if`.** Après `if (typeof x === 'string' && x.length > 0)`, le compilateur sait que `x` est un `string`. Range la valeur vérifiée dans une variable : tu construiras l'objet final avec.
- **Une union discriminée** se reconnaît à un champ littéral commun (`mode: 'traineau'`, `mode: 'cheminee'`…). Après `if (l.mode === 'cheminee')`, TypeScript sait que `l.etage` existe.
- **`Number.isInteger`** dit si un nombre est entier : `2.5`, `NaN` et `'3'` ne le sont pas.
- **Les champs en trop :** renvoyer la donnée reçue (ou `{ ...donnee }`) recopie tout. Construis un nouvel objet, champ par champ.
- **Toutes les erreurs :** un `return` au premier problème n'en signale qu'un. Accumule-les dans un tableau, et décide à la fin.

## Pour aller plus loin (non testé)

- Rends `lireCommande` générique : une fonction `lireListe<T>(donnees: unknown, lire: (v: unknown) => Resultat<T>)` qui lit un tableau de n'importe quoi.
- Ajoute une livraison `drone`, et regarde le compilateur te montrer tous les `switch` à compléter grâce au cas `never`.
- Réécris la validation avec [Zod](https://zod.dev/) et compare : le type `Commande` peut alors être déduit du schéma avec `z.infer`.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [TypeScript Handbook — Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html), dont les unions discriminées et `never`
- [TypeScript Handbook — Generics](https://www.typescriptlang.org/docs/handbook/2/generics.html)
- [Node.js — exécuter du TypeScript](https://nodejs.org/api/typescript.html)
