#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CHECK_DIR="$PWD"
command -v cargo >/dev/null 2>&1 || { echo "Rust (cargo) est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
export CARGO_NET_OFFLINE=true CARGO_TARGET_DIR="$WORK/target" CARGO_TERM_COLOR=never
unset RUSTFLAGS CARGO_BUILD_TARGET CARGO_BUILD_RUSTFLAGS CARGO_ENCODED_RUSTFLAGS RUSTC_WRAPPER CARGO_BUILD_RUSTC_WRAPPER 2>/dev/null || true

echec() { # echec <file with cargo's output> <hint>
  echo "✖ le code compile, sans unsafe"
  grep -E '(^|: )error' "$1" | grep -v 'could not compile' | sort -u | head -10 | sed 's/^/  /' || true
  echo "  $2"
  printf 'ℹ tests 1\nℹ pass 0\nℹ fail 1\nℹ skipped 0\n'; exit 1
}
: > "$WORK/erreurs.txt"
[ -f "$SOLUTION_DIR/src/lib.rs" ] || echec "$WORK/erreurs.txt" "fichier src/lib.rs introuvable"

# Only src/ is taken from the participant: no dependency, and no unsafe.
mkdir -p "$WORK/memoire" "$WORK/verif"
cp -R "$SOLUTION_DIR/src" "$WORK/memoire/src"
cat > "$WORK/memoire/Cargo.toml" <<'TOML'
[package]
name = "memoire"
version = "0.0.0"
edition = "2021"
autobins = false

[lib]
path = "src/lib.rs"

[lints.rust]
unsafe_code = "forbid"
TOML
cat > "$WORK/verif/Cargo.toml" <<'TOML'
[package]
name = "verif"
version = "0.0.0"
edition = "2021"

[[bin]]
name = "verif"
path = "verif.rs"

[dependencies]
memoire = { path = "../memoire" }
TOML
cp "$CHECK_DIR/verif.rs" "$WORK/verif/"
cargo build -q --release --message-format short --manifest-path "$WORK/memoire/Cargo.toml" 2> "$WORK/erreurs.txt" \
  || echec "$WORK/erreurs.txt" "(seule la bibliothèque standard est disponible)"
cargo build -q --release --message-format short --manifest-path "$WORK/verif/Cargo.toml" 2> "$WORK/erreurs.txt" \
  || echec "$WORK/erreurs.txt" "Une méthode manque, ou n'a pas la signature du README."
"$WORK/target/release/verif"
