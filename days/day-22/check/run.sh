#!/bin/sh
# Day 22 tests: run the participant's Makefile on our copy of the project, with a compiler that logs its calls.
set -u
SOLUTION_DIR="$1"
cd "$(dirname "$0")" || exit 1
CHECK_DIR="$PWD"
for outil in make cc; do
  command -v "$outil" >/dev/null 2>&1 || { echo "$outil est nécessaire pour lancer les tests (ou lance Docker)." >&2; exit 1; }
done
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
unset MAKEFLAGS MAKEFILES MFLAGS MAKELEVEL CC CFLAGS CPPFLAGS LDFLAGS LDLIBS 2>/dev/null

# Whatever name the Makefile uses, the compiler is this wrapper: one line per call in $JOURNAL.
VRAI_CC="$(command -v cc)"; JOURNAL="$WORK/journal"; export VRAI_CC JOURNAL
mkdir "$WORK/bin"
cat > "$WORK/bin/cc" <<'CC'
#!/bin/sh
echo "$(basename "$0") $*" >> "$JOURNAL"
exec "$VRAI_CC" "$@"
CC
chmod +x "$WORK/bin/cc"
for n in gcc clang c99 lutin-cc; do cp "$WORK/bin/cc" "$WORK/bin/$n"; done
PATH="$WORK/bin:$PATH"; export PATH

ok=0; ko=0; probleme=""
rate() { probleme="$1"; return 1; }
# A fresh project, whose sources date from 2020.
projet() {
  rm -rf "$WORK/p"; cp -R "$CHECK_DIR/projet" "$WORK/p"; cp "$SOLUTION_DIR/Makefile" "$WORK/p/Makefile"
  chmod -R u+w "$WORK/p"; cd "$WORK/p" || exit 1
  find . -exec touch -t 202001010000 {} +
}
lancer() { : > "$JOURNAL"; make "$@" > "$WORK/sortie" 2>&1 < /dev/null; }
construire() {
  lancer "$@" || rate "« make${*:+ $*} » échoue :
$(tail -5 "$WORK/sortie")" || return 1
  [ -x build/atelier ] || rate "« make${*:+ $*} » ne crée pas build/atelier"
}
# Date what was built from 2021 (folders last, as in real life), so that what we touch next is newer without waiting.
vieillir() { find build -type f -exec touch -t 202101010000 {} +; find build -type d -exec touch -t 202101020000 {} +; }
# The .c files compiled by the last make, sorted, on one line.
compiles() { grep -oE '[A-Za-z0-9_]+\.c( |$)' "$JOURNAL" | tr -d ' ' | sort | tr '\n' ' ' | sed 's/ $//'; }
attend_compiles() { # attend_compiles <expected> <situation>
  c="$(compiles)"
  [ "$c" = "$1" ] || rate "$2
  recompilé : ${c:-rien}
  attendu   : ${1:-rien}"
}
attend_sortie() { s="$(./build/atelier 2>&1)"; case "$s" in *"$1"*) ;; *) rate "build/atelier devrait afficher « $1 », il affiche :
$s" ;; esac; }
TOUS="emballage.c jouet.c main.c stock.c"

t_make() { projet; construire && attend_sortie "Total : 50.00 euros"; }
t_objets() {
  projet; construire && attend_compiles "$TOUS" "premier make : chaque fichier est compilé une fois" || return 1
  n="$(grep -cE '(^| )-c( |$)' "$JOURNAL")"
  [ "$n" = 4 ] || rate "il faut 4 compilations séparées avec -c, puis une édition de liens : ici, $n appel(s) avec -c" || return 1
  d="$(find . -type f ! -path './build/*' ! -path './src/*.c' ! -path './src/*.h' ! -name Makefile)"
  [ -z "$d" ] || rate "tout ce qui est fabriqué va dans build/, mais il y a aussi : $(echo $d)"
}
t_rien() {
  projet; construire || return 1; vieillir; construire || return 1
  [ ! -s "$JOURNAL" ] || rate "rien n'a changé, mais le deuxième make lance encore :
$(head -3 "$JOURNAL")"
}
t_un_c() {
  projet; construire || return 1; vieillir
  sed 's/1250/2250/' src/stock.c > s && cat s > src/stock.c && rm s
  construire && attend_compiles "stock.c" "seul stock.c a changé" && attend_sortie "Total : 60.00 euros"
}
t_entete() {
  projet; construire || return 1; vieillir; touch src/config.h
  construire && attend_compiles "emballage.c" "config.h a changé, seul emballage.c l'inclut" || return 1
  vieillir; touch -t 202001010000 src/config.h; touch src/jouet.h
  construire && attend_compiles "jouet.c main.c stock.c" "jouet.h a changé : jouet.c l'inclut, stock.c et main.c aussi, à travers stock.h"
}
t_entete_supprime() {
  projet; construire || return 1; vieillir
  sed 's/#include "config.h"/#define RUBAN "~~"/' src/emballage.c > s && cat s > src/emballage.c && rm s src/config.h
  construire && attend_sortie '~~[Ours]~~'
}
t_nouveau() {
  projet; construire || return 1; vieillir
  printf 'int neige(void) { return 24; }\n' > src/neige.c
  sed 's/    return 0;/    int neige(void); printf("Neige : %%d cm\\n", neige()); return 0;/' src/main.c | sed 's/%%/%/' > s && cat s > src/main.c && rm s
  construire && attend_sortie "Neige : 24 cm"
}
t_variables() {
  projet; construire CC=lutin-cc CFLAGS=-DSAPIN || return 1
  ! grep -v '^lutin-cc ' "$JOURNAL" > "$WORK/x" || rate "« make CC=lutin-cc » lance quand même :
$(head -2 "$WORK/x")" || return 1
  n="$(grep -E '(^| )-c( |$)' "$JOURNAL" | grep -c -e '-DSAPIN')"
  [ "$n" = 4 ] || rate "« make CFLAGS=-DSAPIN » : l'option arrive à $n compilation(s) sur 4"
}
t_test() {
  projet; lancer -j8 test || rate "« make -j8 test », sans rien de construit, échoue :
$(tail -5 "$WORK/sortie")" || return 1
  grep -q 'tests : ok' "$WORK/sortie" || rate "« make test » doit lancer « build/atelier --test »" || return 1
  vieillir; sed 's/1250/9999/' src/stock.c > s && cat s > src/stock.c && rm s
  ! lancer test || rate "le total est faux, mais « make test » réussit : il doit reconstruire, puis échouer comme le programme"
}
t_clean() {
  projet; construire || return 1
  lancer clean || rate "« make clean » échoue :
$(tail -3 "$WORK/sortie")" || return 1
  [ ! -e build ] || rate "après « make clean », build/ existe encore" || return 1
  [ -f src/main.c ] || rate "« make clean » a supprimé des sources !" || return 1
  lancer clean || rate "un deuxième « make clean » échoue"
}
t_phony() {
  projet; touch all test clean; construire || return 1
  lancer test; grep -q 'tests : ok' "$WORK/sortie" || rate "avec un fichier nommé « test », make test ne fait plus rien :
$(tail -2 "$WORK/sortie")" || return 1
  lancer clean; [ ! -e build ] || rate "avec un fichier nommé « clean », make clean ne fait plus rien :
$(tail -2 "$WORK/sortie")"
}
t_erreur() {
  projet; echo 'int oups( {' >> src/jouet.c
  ! lancer || rate "jouet.c ne compile pas, mais make se termine sans erreur"
}

lister() { while IFS= read -r ligne; do echo "  $ligne"; done; }
juger() { # juger <function> <name>
  probleme=""
  if "$1"; then ok=$((ok + 1)); echo "✔ $2"; else ko=$((ko + 1)); echo "✖ $2"; echo "$probleme" | lister; fi
}
if [ ! -f "$SOLUTION_DIR/Makefile" ]; then
  echo "✖ make construit build/atelier"; echo "  fichier Makefile introuvable"
  printf 'ℹ tests 1\nℹ pass 0\nℹ fail 1\nℹ skipped 0\n'; exit 1
fi
juger t_make "make construit build/atelier"
juger t_objets "chaque .c est compilé à part, tout est dans build/"
juger t_rien "un deuxième make ne fait rien"
juger t_un_c "un .c modifié : lui seul est recompilé"
juger t_entete "un .h modifié : seuls les .c qui l'incluent sont recompilés"
juger t_entete_supprime "un .h supprimé ne bloque pas make"
juger t_nouveau "un nouveau .c est pris en compte tout seul"
juger t_variables "CC et CFLAGS se changent en ligne de commande"
juger t_test "make test construit, teste, et échoue si le test échoue"
juger t_clean "make clean supprime build/, et rien d'autre"
juger t_phony "des fichiers nommés all, test et clean ne gênent pas"
juger t_erreur "une erreur de compilation arrête make"
printf 'ℹ tests %s\nℹ pass %s\nℹ fail %s\nℹ skipped 0\n' "$((ok + ko))" "$ok" "$ko"
[ "$ko" = 0 ]
