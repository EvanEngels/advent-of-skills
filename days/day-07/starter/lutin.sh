#!/usr/bin/env bash
# Jour 7 — le tri des lettres au Père Noël.
#
#   ./lutin.sh compter [fichier]
#   ./lutin.sh top <n> [fichier]
#   ./lutin.sh enfants <ville> [fichier]
#
# Sans fichier, le script lit l'entrée standard. Les règles exactes sont dans le README du jour.

usage() {
  echo "Usage : lutin.sh compter [fichier]" >&2
  echo "        lutin.sh top <n> [fichier]" >&2
  echo "        lutin.sh enfants <ville> [fichier]" >&2
  exit 2
}

[ $# -ge 1 ] || usage
commande="$1"
shift

case "$commande" in
  compter)
    # TODO : afficher le nombre de lettres (ni les commentaires, ni les lignes vides).
    echo "TODO" >&2
    exit 1
    ;;
  top)
    # TODO : afficher les <n> cadeaux les plus demandés, sous la forme « 3 lego ».
    echo "TODO" >&2
    exit 1
    ;;
  enfants)
    # TODO : afficher les prénoms des enfants de <ville>, triés, sans doublon.
    echo "TODO" >&2
    exit 1
    ;;
  *)
    usage
    ;;
esac
