#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js 20 ou plus est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
unset NODE_OPTIONS
exec node checker.mjs "$SOLUTION_DIR"
