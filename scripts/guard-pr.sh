#!/usr/bin/env bash
# PR guard, run by CI from the base branch (never from the PR's own copy of this file).
# Accepts the PR only if every change is inside solutions/day-XX/<author>/ for one unlocked day.
#
# Env: AUTHOR (PR author login), OWNER (repo owner), BASE_SHA, HEAD_SHA. Writes day= and dir= to $GITHUB_OUTPUT.
set -euo pipefail

: "${AUTHOR:?}" "${BASE_SHA:?}" "${HEAD_SHA:?}"
MAX_FILE_BYTES=$((1024 * 1024))

fail() { echo "::error::$1"; exit 1; }

[[ "$AUTHOR" =~ ^[A-Za-z0-9-]{1,39}$ ]] || fail "Unexpected PR author login: $AUTHOR"

CHANGED="$(git diff --name-only --no-renames "$BASE_SHA...$HEAD_SHA")"
[ -n "$CHANGED" ] || fail "This PR changes no files."

# Maintainer PRs (CI, scripts, docs) skip the solution rules, as long as they touch no solution.
if [ -n "${OWNER:-}" ] && [ "$AUTHOR" = "$OWNER" ] && ! grep -q '^solutions/' <<< "$CHANGED"; then
  echo "✅ Maintainer PR by $AUTHOR: solution checks skipped"
  echo "day=" >> "${GITHUB_OUTPUT:-/dev/null}"
  exit 0
fi

DAY=""
while IFS= read -r path; do
  if [[ "$path" =~ ^solutions/day-([0-9]{2})/([^/]+)/.+ ]]; then
    day="${BASH_REMATCH[1]}"
    owner="${BASH_REMATCH[2]}"
  else
    fail "Only solutions/day-XX/$AUTHOR/ may be changed. Offending file: $path"
  fi
  [ "$owner" = "$AUTHOR" ] || fail "The folder must be named after your GitHub login ($AUTHOR), not '$owner': $path"
  if [ -z "$DAY" ]; then
    DAY="$day"
  elif [ "$DAY" != "$day" ]; then
    fail "One day per PR, please (found day-$DAY and day-$day)."
  fi
done <<< "$CHANGED"

[ -f "days/day-$DAY/day.json" ] || fail "Day $DAY is not unlocked yet."

DIR="solutions/day-$DAY/$AUTHOR"
FILE_COUNT=0
# Inspect the PR's tree for that folder: no symlinks, no submodules, no huge files, no build output.
while IFS=$'\t' read -r meta path; do
  read -r mode type object <<< "$meta"
  FILE_COUNT=$((FILE_COUNT + 1))
  case "$mode" in
    120000) fail "Symlinks are not allowed: $path" ;;
    160000) fail "Submodules are not allowed: $path" ;;
  esac
  [ "$type" = "blob" ] || fail "Unexpected entry: $path"
  size="$(git cat-file -s "$object")"
  [ "$size" -le "$MAX_FILE_BYTES" ] || fail "File larger than 1 MB: $path"
  case "/$path/" in
    */node_modules/*|*/target/*|*/dist/*|*/build/*|*/.git/*) fail "Build output or dependencies must not be committed: $path" ;;
  esac
done < <(git ls-tree -r "$HEAD_SHA" -- "$DIR/")

[ "$FILE_COUNT" -gt 0 ] || fail "$DIR is empty in this PR."
[ "$FILE_COUNT" -le 200 ] || fail "Too many files in $DIR ($FILE_COUNT, max 200)."

echo "✅ PR OK: day $DAY, folder $DIR ($FILE_COUNT files)"
{
  echo "day=$DAY"
  echo "dir=$DIR"
} >> "${GITHUB_OUTPUT:-/dev/null}"
