#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CHECK_DIR="$PWD"
command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1 || { echo "Node.js et npm sont nécessaires pour lancer les tests (ou lance Docker)." >&2; exit 1; }

TS_VERSION=7.0.2
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
# The compiler is the only dependency: pinned, installed in a throwaway folder, no install scripts.
if ! npm install --prefix "$WORK/ts" --no-save --no-audit --no-fund --ignore-scripts --loglevel=error \
     "typescript@$TS_VERSION" > "$WORK/npm.log" 2>&1; then
  echo "Impossible d'installer TypeScript $TS_VERSION (réseau ?) :" >&2
  cat "$WORK/npm.log" >&2
  exit 1
fi
node "$CHECK_DIR/checker.mjs" "$SOLUTION_DIR" "$WORK" "$WORK/ts/node_modules/.bin/tsc"
