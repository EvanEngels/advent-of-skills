# Jour 20 — L'API de l'atelier

> **Techno :** Node.js · **Difficulté :** ⭐⭐ · **Durée :** ~1 h 15
> **Skill à la clé :** *Concevoir une API REST propre — les bons codes HTTP, une validation qui aide celui qui l'appelle, la pagination, et la lecture d'un corps de requête sans piège.*

## Pourquoi c'est utile

Derrière chaque appli mobile et chaque site, il y a une API. La différence entre une bonne et une mauvaise se voit le jour où ça se passe mal : est-ce qu'elle répond « 500 », ou est-ce qu'elle dit **quel champ** corriger ?

Au Jour 1, tu as démarré un serveur. Aujourd'hui, tu construis une vraie API, **sans framework**. Après ça, tu sauras exactement ce qu'Express, Fastify ou NestJS font à ta place.

## Ce que tu dois faire

Dans `solutions/day-20/<ton-login>/serveur.mjs`, exporte une fonction `creerServeur()` qui renvoie un serveur `http`, **sans appeler `listen`**. Les jouets vivent en mémoire, et chaque serveur a les siens.

| Requête | Réponse |
|---|---|
| `POST /jouets` | `201`, le jouet créé, et l'en-tête `Location: /jouets/1` |
| `GET /jouets` | `200`, une page de jouets |
| `GET /jouets/:id` | `200`, le jouet |
| `PATCH /jouets/:id` | `200`, le jouet modifié |
| `DELETE /jouets/:id` | `204`, sans corps |

```console
$ curl -s localhost:3000/jouets -H 'Content-Type: application/json' -d '{"nom":"Train","prix":12.5}'
{"id":1,"nom":"Train","prix":12.5,"stock":0}
$ curl -s localhost:3000/jouets -H 'Content-Type: application/json' -d '{"nom":"","prix":-1}'
{"erreur":"Jouet invalide","champs":{"nom":"un texte de 1 à 50 caractères","prix":"un nombre positif ou nul"}}
```

## Les règles exactes

**Un jouet**

- `nom` : un texte de 1 à 50 caractères, une fois les espaces retirés au début et à la fin. C'est ce nom nettoyé qui est gardé. Obligatoire.
- `prix` : un nombre positif ou nul. `"12"` est un texte, pas un nombre. Obligatoire.
- `stock` : un entier positif ou nul. `0` par défaut.
- `id` : donné par le serveur, à partir de `1`. Il ne resert **jamais**, même après une suppression.

**La liste** : `GET /jouets?page=2&limite=5&q=ours` renvoie `{ "total", "page", "limite", "jouets" }`.

- `page` commence à 1 et vaut 1 par défaut. `limite` va de 1 à 100 et vaut 10 par défaut. Sinon : `400`.
- `q` garde les jouets dont le nom contient ce texte, sans tenir compte des majuscules.
- `total` compte tous les jouets trouvés, pas seulement ceux de la page. Une page trop loin est vide, ce n'est pas une erreur.
- Les jouets sont dans l'ordre de création.

**La modification** : `PATCH` ne change que les champs donnés. Si un seul est invalide, **rien** ne change.

**Les erreurs** : toujours du JSON, avec un texte dans `erreur`.

| Code | Quand |
|---|---|
| `400` | Le corps n'est pas du JSON valide, ou un paramètre de la liste est invalide |
| `404` | La route ou le jouet n'existe pas (`/jouets/abc` et `/jouets/1abc` compris) |
| `405` | La route existe, mais pas avec cette méthode. L'en-tête `Allow` liste celles qui marchent |
| `413` | Le corps dépasse 100 000 octets |
| `415` | Le `Content-Type` n'est pas `application/json` (avec ou sans `; charset=utf-8`) |
| `422` | Le JSON est valide, mais pas le jouet |

Pour une erreur `422` sur un objet, `champs` contient **tous** les champs en faute, et rien d'autre. Un champ inconnu est une faute, `id` compris.

Toutes les réponses avec un corps ont un `Content-Type: application/json`.

## Pour commencer

```bash
mkdir -p solutions/day-20/<ton-login>
```

```bash
cp days/day-20/starter/* solutions/day-20/<ton-login>/
```

```bash
cd solutions/day-20/<ton-login> && node --watch demarrer.mjs
```

Il te faut **Node.js 20.11 ou plus**. Aucun paquet npm.

## Comment c'est testé

Chaque test démarre un serveur tout neuf et lui parle en HTTP.

| Test | Ce qui est vérifié |
|---|---|
| Démarrage | `creerServeur()` est exportée et renvoie un serveur. |
| `POST` | `201`, `Location`, le nom nettoyé, le stock par défaut. |
| `GET` d'un jouet | Le jouet, et sept adresses qui donnent `404`. |
| `PATCH` | Modification partielle, et tout ou rien en cas d'erreur. |
| `DELETE` | `204`, puis `404`, et un `id` jamais réutilisé. |
| Validation | Dix jouets invalides et le détail de leurs champs, et quatre corps qui ne sont pas des objets. |
| Liste | Pagination, recherche, et sept paramètres invalides. |
| Format | JSON cassé, mauvais `Content-Type`. |
| Méthodes | `405` et `Allow`. |
| Taille | Un corps trop gros, avec et sans `Content-Length`. |
| Morceaux | Un corps coupé au milieu d'un accent et d'un emoji. |

## Tester

```bash
./scripts/check.sh 20 <ton-login>
```

## Indices (sans spoiler)

- **Une seule sortie d'erreur :** crée une classe d'erreur avec un `statut`, lance-la depuis n'importe où, et transforme-la en réponse à un seul endroit.
- **L'adresse :** `new URL(req.url, 'http://atelier')` sépare le chemin des paramètres.
- **Lire le corps :** `for await (const morceau of req)`. Un morceau est un `Buffer`, et un `é` peut être coupé en deux : assemble les octets **avant** d'en faire du texte.
- **La taille :** `Content-Length` est facultatif, et l'appelant peut mentir. Compte ce qui arrive vraiment.
- **`parseInt('1abc')`** vaut `1`. Méfie-toi.
- **`fetch` ou `curl -i`** te montrent le statut et les en-têtes pendant que tu codes.

## Pour aller plus loin (non testé)

- Renvoie un `ETag`, et `304` quand rien n'a changé.
- Refais la même API avec Fastify, et compare le nombre de lignes.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Les codes de réponse HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP/Reference/Status), en français
- [Le module `http` de Node.js](https://nodejs.org/api/http.html), en anglais
