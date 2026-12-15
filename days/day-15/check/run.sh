#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
command -v go >/dev/null 2>&1 || { echo "Go est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
# Neutralise the caller's Go settings: no toolchain download, no workspace, no extra flags.
export GOFLAGS= GOTOOLCHAIN=local GOWORK=off
BIN_DIR="$(mktemp -d)"
trap 'rm -rf "$BIN_DIR"' EXIT
go build -o "$BIN_DIR/checker" checker.go
"$BIN_DIR/checker" "$SOLUTION_DIR"
