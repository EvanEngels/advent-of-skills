#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v node >/dev/null 2>&1 || { echo "Node.js est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
node checker.mjs "$SOLUTION_DIR"
