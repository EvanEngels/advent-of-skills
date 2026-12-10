#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v java >/dev/null 2>&1 || { echo "Java (JDK 21 ou plus) est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
# Checker.java compiles the participant's sources itself (javax.tools) and calls them by reflection.
java -Xmx512m -XX:+UseSerialGC Checker.java "$SOLUTION_DIR"
