#!/usr/bin/env bash
# Jour 12 — qui a cassé le jouet ?
#   ./trouve.sh <dépôt> <bon-commit>
# Affiche le hash complet du premier commit cassé entre <bon-commit> et HEAD, et rien d'autre.
set -euo pipefail

# TODO : sans exactement 2 arguments, un message d'usage sur stderr et le code 2.

# TODO : dans le dépôt, lancer git bisect entre <bon-commit> (bon) et HEAD (cassé),
#        en laissant ./verifier.sh juger chaque commit.

# TODO : afficher le hash du premier commit cassé, puis rendre le dépôt comme il était.

echo "trouve.sh n'est pas encore écrit." >&2
exit 1
