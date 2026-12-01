#!/usr/bin/env bash
# Run a day's tests against a participant's solution.
#
#   ./scripts/check.sh <day> <login> [--docker|--native]
#   ./scripts/check.sh <day> --dir <path> [--docker|--native]
#
# Default mode: docker if the daemon is reachable and the day allows it, native otherwise.
set -euo pipefail

usage() {
  echo "Usage: $0 <day> <login> [--docker|--native]" >&2
  echo "       $0 <day> --dir <solution-path> [--docker|--native]" >&2
  exit 2
}

[ $# -ge 2 ] || usage
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

DAY_NUM="$1"; shift
[[ "$DAY_NUM" =~ ^[0-9]{1,2}$ ]] || { echo "Invalid day: $DAY_NUM" >&2; exit 2; }
DAY="$(printf '%02d' "$((10#$DAY_NUM))")"

SOLUTION=""
MODE="auto"
while [ $# -gt 0 ]; do
  case "$1" in
    --dir) [ $# -ge 2 ] || usage; SOLUTION="$2"; shift 2 ;;
    --docker) MODE="docker"; shift ;;
    --native) MODE="native"; shift ;;
    -*) usage ;;
    *)
      [[ "$1" =~ ^[A-Za-z0-9-]{1,39}$ ]] || { echo "Invalid GitHub login: $1" >&2; exit 2; }
      SOLUTION="$ROOT/solutions/day-$DAY/$1"; shift ;;
  esac
done
[ -n "$SOLUTION" ] || usage

DAY_DIR="$ROOT/days/day-$DAY"
[ -f "$DAY_DIR/day.json" ] || { echo "Day $DAY is not unlocked yet (no days/day-$DAY)." >&2; exit 1; }
[ -d "$SOLUTION" ] || { echo "Solution folder not found: $SOLUTION" >&2; exit 1; }
SOLUTION="$(cd "$SOLUTION" && pwd)"

# day.json keeps one key per line, so a sed read is enough (no jq/node needed).
json_field() { sed -n "s/^[[:space:]]*\"$1\":[[:space:]]*\"\{0,1\}\([^\",]*\)\"\{0,1\},\{0,1\}[[:space:]]*$/\1/p" "$DAY_DIR/day.json" | head -1; }
IMAGE="$(json_field image)"
NETWORK="$(json_field network)"
RUNNER="$(json_field runner)"

if [ "$MODE" = "auto" ]; then
  if [ "$RUNNER" != "host" ] && [ -n "$IMAGE" ] && docker info >/dev/null 2>&1; then
    MODE="docker"
  else
    MODE="native"
  fi
fi
if [ "$MODE" = "docker" ] && [ "$RUNNER" = "host" ]; then
  echo "Day $DAY runs on the host (runner: host), switching to native." >&2
  MODE="native"
fi

echo "▶ Day $DAY — $(json_field title)"
echo "  solution: ${SOLUTION#"$ROOT"/}"
echo "  mode:     $MODE${IMAGE:+ ($IMAGE)}"
echo

if [ "$MODE" = "docker" ]; then
  [ -n "$IMAGE" ] || { echo "No image in day.json." >&2; exit 1; }
  NET_FLAG="--network=none"
  [ "$NETWORK" = "true" ] && NET_FLAG=""
  # shellcheck disable=SC2086
  docker run --rm $NET_FLAG \
    --memory=1g --cpus=2 --pids-limit=512 \
    --security-opt=no-new-privileges \
    -v "$DAY_DIR/check:/check:ro" \
    -v "$SOLUTION:/solution:ro" \
    -w /check \
    "$IMAGE" sh /check/run.sh /solution
else
  sh "$DAY_DIR/check/run.sh" "$SOLUTION"
fi
