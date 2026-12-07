#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v python3 >/dev/null 2>&1 || { echo "Python 3 est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
command -v bash >/dev/null 2>&1 || { echo "bash est nécessaire pour lancer les tests." >&2; exit 1; }
python3 -B test_lutin.py "$SOLUTION_DIR"
