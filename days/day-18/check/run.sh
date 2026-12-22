#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v php >/dev/null 2>&1 || { echo "PHP est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
php -d display_errors=stderr -d error_reporting=-1 -d max_execution_time=60 test_livre.php "$SOLUTION_DIR"
