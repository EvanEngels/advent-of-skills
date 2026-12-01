#!/bin/sh
# Entry point called by scripts/check.sh, natively or inside the day's image.
#   $1 = absolute path to the participant's solution folder (read-only in CI).
# Exit 0 = pass. Copy the solution to a temp folder first if the exercise needs to build or write files.
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
echo "TODO: test $SOLUTION_DIR"
exit 1
