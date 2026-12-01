# Jour 01 — Un serveur HTTP sans framework

> **Techno :** Node.js · **Difficulté :** ⭐ · **Durée :** ~30 min
> **Skill à la clé :** *Node.js — serveur HTTP natif (`node:http`), routing, codes de statut, en-têtes.*

## Pourquoi c'est utile

Express, Fastify, Next… Tous ces frameworks reposent sur le même module : `node:http`. Savoir écrire un serveur à la main, c'est comprendre ce qu'est vraiment une requête HTTP : une méthode, une URL, des en-têtes et un corps. Et une réponse : un code de statut, un `Content-Type`, un corps. Le jour où un framework fait quelque chose de bizarre, c'est ce savoir-là qui te débloque.

## Ce que tu dois faire

Dans `solutions/day-01/<ton-login>/`, crée un fichier **`server.js`** qui démarre un serveur HTTP :

- sur le port indiqué par la variable d'environnement **`PORT`** (`3000` si elle n'est pas définie) ;
- **sans aucune dépendance npm** : uniquement les modules intégrés à Node.

Routes attendues :

| Méthode | Chemin | Statut | `Content-Type` | Corps |
|---|---|---|---|---|
| `GET` | `/` | `200` | `text/html` | Une page HTML avec un `<h1>` qui contient `Jour 1`. Mets-y le visuel que tu veux : sapin, ASCII art, CSS… |
| `GET` | `/health` | `200` | `text/plain` | `ok` |
| `GET` | `/api/hello?name=Ada` | `200` | `application/json` | `{ "message": "Hello Ada!" }` (et `Hello world!` sans paramètre `name`) |
| autre méthode | `/`, `/health`, `/api/hello` | `405` | — | En-tête `Allow: GET` obligatoire |
| n'importe laquelle | autre chemin | `404` | `application/json` | `{ "error": "Not found" }` |

La query string ne fait pas partie du chemin : `/health?x=1` répond comme `/health`.

## Contraintes

- Pas de `package.json` avec des `dependencies`. Si tu veux un `package.json`, laisse-le sans dépendances.
- Un seul fichier suffit. Tu peux en faire plusieurs si tu veux, mais `server.js` doit être le point d'entrée (`node server.js`).

## Tester

```bash
./scripts/check.sh 1 <ton-login>
```

Ou à la main :

```bash
PORT=4000 node solutions/day-01/<ton-login>/server.js
```

```bash
curl -i "http://localhost:4000/api/hello?name=Ada"
```

## Pour aller plus loin (non testé)

- Un en-tête `Content-Length` correct (attention aux caractères accentués : on compte en octets, pas en caractères).
- Un arrêt propre sur `SIGTERM` (`server.close()`).
- Un log d'une ligne par requête : méthode, chemin, statut, durée en ms.

## Besoin d'aide ?

Pose ta question dans les [Discussions (Q&A)](https://github.com/EvanEngels/advent-of-skills/discussions/categories/q-a), avec « Jour 1 » dans le titre et la sortie de `check.sh`.

## Ressources

- [Doc Node.js — `http.createServer`](https://nodejs.org/api/http.html#httpcreateserveroptions-requestlistener)
- [Doc Node.js — `URL`](https://nodejs.org/api/url.html#class-url)
- [MDN — Codes de statut HTTP](https://developer.mozilla.org/fr/docs/Web/HTTP/Status)
