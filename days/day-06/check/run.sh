#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CHECK_DIR="$PWD"
command -v cargo >/dev/null 2>&1 || { echo "Rust (cargo) est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
# Neutralise the caller's Rust settings: offline, our own target dir, no extra flags, warnings never fatal.
export CARGO_NET_OFFLINE=true CARGO_TARGET_DIR="$WORK/target" CARGO_TERM_COLOR=never RUSTFLAGS="--cap-lints=warn"
unset CARGO_BUILD_TARGET CARGO_BUILD_RUSTFLAGS CARGO_ENCODED_RUSTFLAGS RUSTC_WRAPPER CARGO_BUILD_RUSTC_WRAPPER 2>/dev/null || true

# The participant's crate: only src/ is used. Their Cargo.toml only gives the edition (no dependencies).
edition=2024
if [ -f "$SOLUTION_DIR/Cargo.toml" ]; then
  e="$(sed -n 's/^[[:space:]]*edition[[:space:]]*=[[:space:]]*"\(20[0-9][0-9]\)".*/\1/p' "$SOLUTION_DIR/Cargo.toml" | head -1)"
  case "$e" in 2015|2018|2021|2024) edition="$e" ;; esac
fi
mkdir -p "$WORK/lutins" "$WORK/verif"
cat > "$WORK/lutins/Cargo.toml" <<EOF
[package]
name = "lutins"
version = "0.0.0"
edition = "$edition"
autobins = false
autoexamples = false
autotests = false
autobenches = false

[lib]
path = "src/lib.rs"
EOF
cat > "$WORK/verif/Cargo.toml" <<'EOF'
[package]
name = "verif"
version = "0.0.0"
edition = "2021"
autobins = false

[[bin]]
name = "checker"
path = "checker.rs"

[dependencies]
lutins = { path = "../lutins", optional = true }

[features]
lib = ["dep:lutins"]
EOF
cp "$CHECK_DIR/checker.rs" "$WORK/verif/checker.rs"

failed() {
  cargo build -q --manifest-path "$WORK/verif/Cargo.toml"
  "$WORK/target/debug/checker" --build-failed "$1" "$WORK/errors.txt" || exit 1
  exit 1
}

if [ ! -f "$SOLUTION_DIR/src/lib.rs" ]; then
  : > "$WORK/errors.txt"
  failed absent
fi
cp -R "$SOLUTION_DIR/src" "$WORK/lutins/src"
if ! cargo build -q --message-format short --manifest-path "$WORK/lutins/Cargo.toml" 2> "$WORK/errors.txt"; then
  failed compile
fi
if ! cargo build -q --message-format short --features lib --manifest-path "$WORK/verif/Cargo.toml" 2> "$WORK/errors.txt"; then
  failed signature
fi
# The report comes out on fd 3; what the participant's code prints is dropped.
CHECK_REPORT_FD=3 "$WORK/target/debug/checker" 3>&1 >/dev/null 2>&1
