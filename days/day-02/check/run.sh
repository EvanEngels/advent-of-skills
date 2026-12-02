#!/bin/sh
# Day 2 runs on the host (runner: host): the tests drive Docker themselves.
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
if ! command -v docker >/dev/null 2>&1 || ! docker info >/dev/null 2>&1; then
  echo "Le jour 2 a besoin de Docker : installe-le (Docker Desktop, OrbStack, Colima…) et lance-le avant les tests." >&2
  exit 1
fi
command -v node >/dev/null 2>&1 || { echo "Node.js (18 ou plus) est nécessaire pour lancer les tests." >&2; exit 1; }
SOLUTION_DIR="$SOLUTION_DIR" node --test --test-reporter=spec docker.test.mjs
