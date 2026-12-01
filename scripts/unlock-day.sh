#!/usr/bin/env bash
# Copy one day from the private content repo into days/.
#   scripts/unlock-day.sh <day> <content-repo-path>
# Anything under solution/ or reference/ in the content repo stays private.
set -euo pipefail

[ $# -eq 2 ] || { echo "Usage: $0 <day> <content-repo-path>" >&2; exit 2; }
[[ "$1" =~ ^[0-9]{1,2}$ ]] || { echo "Invalid day: $1" >&2; exit 2; }
DAY="$(printf '%02d' "$((10#$1))")"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SRC="$2/days/day-$DAY"
DEST="$ROOT/days/day-$DAY"

if [ -d "$DEST" ]; then
  echo "Day $DAY already unlocked, nothing to do."
  exit 0
fi
[ -f "$SRC/day.json" ] || { echo "::error::Day $DAY not found in the content repo ($SRC/day.json missing)."; exit 1; }
[ -f "$SRC/check/run.sh" ] || { echo "::error::Day $DAY has no check/run.sh."; exit 1; }

mkdir -p "$DEST"
rsync -a --exclude 'solution/' --exclude 'reference/' --exclude '.DS_Store' "$SRC/" "$DEST/"
echo "🔓 Day $DAY unlocked"
