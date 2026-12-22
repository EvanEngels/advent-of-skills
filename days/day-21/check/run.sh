#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CHECK_DIR="$PWD"
command -v swiftc >/dev/null 2>&1 || { echo "Swift est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
bilan() { printf 'ℹ tests %s\nℹ pass %s\nℹ fail %s\nℹ skipped 0\n' "$(($1 + $2))" "$1" "$2"; }

# Only Plan.swift is taken from the participant; Etape.swift is ours.
if [ ! -f "$SOLUTION_DIR/Plan.swift" ]; then
  echo "✖ Plan.swift compile"; echo "  fichier Plan.swift introuvable"; bilan 0 1; exit 1
fi
cp "$SOLUTION_DIR/Plan.swift" "$CHECK_DIR/Etape.swift" "$WORK/"
cp "$CHECK_DIR/verif.swift" "$WORK/main.swift"
cd "$WORK"
if ! swiftc -O -swift-version 5 -suppress-warnings -module-cache-path "$WORK/cache" -o verif Plan.swift Etape.swift main.swift > build.txt 2>&1; then
  echo "✖ Plan.swift compile"
  grep 'error:' build.txt | sed 's#^.*/##' | sort -u | head -12 | sed 's/^/  /' || true
  echo "  (une erreur dans main.swift veut dire qu'une méthode n'a pas la signature du README)"
  bilan 0 1; exit 1
fi
echo "✔ Plan.swift compile"
ok=1; ko=0; n=0
# One process per test: a crash or a stack overflow only costs its own test.
./verif --liste > noms.txt
while IFS= read -r nom; do
  code=0; ./verif "$n" 2> stderr.txt || code=$?
  case "$code" in
    0) ok=$((ok + 1)) ;;
    1) ko=$((ko + 1)) ;;
    *) ko=$((ko + 1)); echo "✖ $nom"; echo "  ton programme s'est arrêté brutalement (code $code)"
       { grep -m1 -E 'Fatal error|not yet|pas encore' stderr.txt || echo "indice : récursion trop profonde, ou indice hors du tableau ?"; } | sed 's#^.*/##; s/^/  /' ;;
  esac
  n=$((n + 1))
done < noms.txt
bilan "$ok" "$ko"
[ "$ko" = 0 ]
