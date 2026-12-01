#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
SOLUTION_DIR="$SOLUTION_DIR" node --test --test-reporter=spec server.test.mjs
