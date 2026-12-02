# Jour 02 — Dockeriser un serveur Node.js

> **Techno :** Docker · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *Docker — écrire un Dockerfile de production : image légère et versionnée, utilisateur non-root, healthcheck, arrêt propre.*

## Pourquoi c'est utile

« Ça marche sur ma machine » s'arrête le jour où ton code tourne dans un conteneur. Presque tout ce qui part en production aujourd'hui passe par une image Docker : Kubernetes, Cloud Run, Fly, Railway, une CI… Écrire un `Dockerfile` qui *build*, c'est facile. Écrire un `Dockerfile` qui est léger, qui ne tourne pas en root, qui ne fuit pas tes secrets et qui s'arrête proprement, c'est là que se joue la différence entre un projet perso et un service qu'on peut déployer.

## Ce que tu dois faire

Dans `solutions/day-02/<ton-login>/`, mets :

- **`server.js`** : ton serveur du jour 1, ou celui fourni dans [`starter/server.js`](starter/server.js). Tu as le droit de le modifier.
- **`Dockerfile`** : construit une image qui lance ce serveur.
- **`.dockerignore`**.

Ce que les tests vérifient, dans l'ordre :

| Test | Ce qui est attendu |
|---|---|
| Fichiers | `Dockerfile` et `.dockerignore` existent. |
| Version de l'image de base | Chaque `FROM` fixe une version : un tag avec un numéro (`xx:22-quelquechose`) ou un digest `@sha256:…`. Pas de `latest`, pas de tag qui bouge comme `alpine` ou `lts`. |
| Build | `docker build` passe. |
| Taille | L'image finale pèse **moins de 300 Mo**. |
| Utilisateur | Le conteneur **ne tourne pas en root**. |
| Port | Un port est déclaré avec `EXPOSE`. |
| Fuites | Les tests ajoutent un fichier `.env` et un dossier `node_modules/` dans ton dossier juste avant le build. **Aucun des deux ne doit se retrouver dans l'image.** |
| Ça répond | Les tests lancent le conteneur sans aucune option et publient ton port `EXPOSE` : `GET /health` doit répondre `200` avec `ok`. |
| Healthcheck | L'image déclare un `HEALTHCHECK`, et Docker finit par marquer le conteneur `healthy`. |
| Arrêt | `docker stop` arrête le conteneur en **moins de 3 secondes**. |

## Contraintes

- Pas de `docker-compose.yml` nécessaire : un `Dockerfile` seul.
- Aucune dépendance npm.
- Les tests construisent et lancent ton image eux-mêmes. N'inclus aucune image déjà construite.

## Tester

Il te faut Docker (Docker Desktop, OrbStack, Colima…) et Node.js 18 ou plus.

```bash
./scripts/check.sh 2 <ton-login>
```

Et à la main :

```bash
docker build -t jour2 solutions/day-02/<ton-login>
```

```bash
docker run --rm -p 4000:3000 jour2
```

Remplace `3000` par le port de ton `EXPOSE`. Dans un autre terminal :

```bash
curl -i http://localhost:4000/health
```

```bash
docker ps
```

La colonne `STATUS` affiche `(healthy)` quand ton healthcheck fonctionne.

## Indices (sans spoiler)

- **Taille :** les images officielles existent en plusieurs variantes. Compare-les sur Docker Hub.
- **Root :** lis la doc de l'image de base, il y a peut-être déjà un utilisateur prêt à l'emploi.
- **Ça répond pas :** dans un conteneur, `localhost` ne veut pas dire la même chose que sur ta machine.
- **Healthcheck :** sa commande s'exécute *dans* le conteneur, avec les seuls outils présents dans l'image.
- **`docker stop` trop lent :** Docker envoie `SIGTERM`, attend 10 s, puis tue le processus. Demande-toi quel processus reçoit ce signal et ce qu'il en fait. Les mots-clés à chercher : *PID 1*, forme *exec* contre forme *shell* de `CMD`.

## Pour aller plus loin (non testé)

- Un build **multi-stage**, même si ici il n'y a rien à compiler.
- Des labels OCI (`org.opencontainers.image.source`, `…version`).
- Un `docker-compose.yml` avec la limite mémoire et le redémarrage automatique.
- Scanner ton image : `docker scout cves` ou `trivy image`.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Docker docs — Dockerfile reference](https://docs.docker.com/reference/dockerfile/)
- [Docker docs — Build best practices](https://docs.docker.com/build/building/best-practices/)
- [Docker docs — `.dockerignore`](https://docs.docker.com/build/concepts/context/#dockerignore-files)
- [Image officielle `node` sur Docker Hub](https://hub.docker.com/_/node)
