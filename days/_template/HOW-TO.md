# Créer un nouveau jour

1. Copie `days/_template/` vers `days/day-XX/` (dans le repo de contenu privé).
2. Remplis `day.json` : une clé par ligne (le script de check la lit sans jq).
   - `level` : 1, 2 ou 3 (100, 150 ou 200 XP).
   - `image` : l'image Docker officielle qui contient la toolchain (`node:22-alpine`, `golang:1.23-alpine`, `rust:1-alpine`, `python:3.13-alpine`…).
   - `network` : `true` seulement si l'exercice doit télécharger des dépendances.
   - `runner` : `docker` par défaut ; `host` pour un exercice qui doit lancer Docker lui-même (le jour Dockerfile, par exemple). Le check tourne alors directement sur la VM jetable de GitHub Actions, qui n'a ni secret ni token en écriture.
3. Écris l'énoncé dans `README.md`, en décrivant exactement ce que les tests vérifient.
4. Écris `check/run.sh` et les tests. Valide avec une vraie solution (qui passe) et une solution cassée (qui échoue) :
   ```bash
   ./scripts/check.sh XX --dir /chemin/vers/ma-solution
   ```
