#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v ruby >/dev/null 2>&1 || { echo "Ruby est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
export RUBYOPT= LANG=C.UTF-8
ruby -E UTF-8:UTF-8 test_carnet.rb "$SOLUTION_DIR"
