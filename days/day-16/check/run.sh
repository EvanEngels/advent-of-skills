#!/bin/sh
set -eu
SOLUTION_DIR="$1"
cd "$(dirname "$0")"
CC="${CC:-cc}"
command -v "$CC" >/dev/null 2>&1 || { echo "Il faut un compilateur C, gcc ou clang (ou lance Docker)." >&2; exit 1; }
B="$(mktemp -d)"
trap 'rm -rf "$B"' EXIT
STD="-std=c17 -D_POSIX_C_SOURCE=200809L"
SAN="-g -O1 -fsanitize=address,undefined -fno-sanitize-recover=undefined -fno-omit-frame-pointer"

# The tests' own files, always compiled the same way.
cp inventaire.h compte.h "$B/"
"$CC" -std=gnu11 -O1 -c compte.c -o "$B/compte.o"
"$CC" -std=gnu11 $SAN -I"$B" -c verif.c -o "$B/verif-asan.o"
"$CC" -std=gnu11 -O2 -I"$B" -c verif.c -o "$B/verif-rapide.o"

if [ ! -f "$SOLUTION_DIR/inventaire.c" ]; then
  echo "fichier inventaire.c introuvable dans $SOLUTION_DIR." > "$B/erreurs.txt"
  "$CC" -std=gnu11 -O1 -c stub.c -o "$B/stub.o"
  "$CC" "$B/verif-rapide.o" "$B/stub.o" "$B/compte.o" -o "$B/verif-seul"
  exec "$B/verif-seul" --pas-compile "$B/erreurs.txt"
fi
# Only inventaire.c is taken from the solution: the header is the tests' copy.
cp "$SOLUTION_DIR/inventaire.c" "$B/inventaire.c"
cd "$B"
if ! "$CC" $STD $SAN -I. -include compte.h -c inventaire.c -o inventaire-asan.o 2> erreurs.txt; then
  "$CC" -std=gnu11 -O1 -c "$OLDPWD/stub.c" -o stub.o
  "$CC" verif-rapide.o stub.o compte.o -o verif-seul
  exec ./verif-seul --pas-compile erreurs.txt
fi
"$CC" $STD -Wall -Wextra -pedantic -I. -c inventaire.c -o /dev/null 2> avertissements.txt || true
"$CC" $STD -O2 -I. -c inventaire.c -o inventaire-rapide.o
"$CC" -fsanitize=address,undefined verif-asan.o inventaire-asan.o compte.o -o verif-asan
"$CC" verif-rapide.o inventaire-rapide.o compte.o -o verif-rapide
ASAN_OPTIONS="detect_leaks=0:abort_on_error=0:halt_on_error=1" UBSAN_OPTIONS="print_stacktrace=1" \
  ./verif-asan avertissements.txt "$B/verif-rapide"
