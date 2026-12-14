#!/bin/sh
# Fabrique un dépôt d'entraînement pour le jour 12 : 60 commits, et l'un d'eux casse le jouet.
#   sh fabrique-depot.sh [dossier]        (par défaut : ./atelier)
# Le bon commit porte le tag v1.0. À toi de trouver le fautif :
#   ./trouve.sh atelier v1.0
set -eu
dir=${1:-atelier}
[ ! -e "$dir" ] || { echo "$dir existe déjà : choisis un autre dossier ou supprime-le." >&2; exit 1; }

git init -q -b main "$dir" 2>/dev/null || { git init -q "$dir" && git -C "$dir" checkout -q -b main; }
cd "$dir"
git config user.name "Lutin"
git config user.email "lutin@pole-nord.example"

cat > verifier.sh <<'VERIF'
#!/bin/sh
# Le test des lutins, à lancer à la racine du dépôt :
#   code 0 = le jouet marche, 1 = il est cassé, 125 = impossible à tester (le jouet ne se lance même pas).
if [ -n "${COMPTEUR_VERIF:-}" ]; then echo . >> "$COMPTEUR_VERIF"; fi
sh -n jouet.sh 2>/dev/null || exit 125
[ "$(sh jouet.sh 2 3 2>/dev/null)" = "5" ] || exit 1
exit 0
VERIF
chmod +x verifier.sh

# Le fautif et les commits « en travaux » changent à chaque fabrication.
seed=$(od -An -N2 -tu2 /dev/urandom | tr -d ' ')
fautif=$(( 12 + seed % 40 ))
travaux=$(( (fautif + 9 + seed % 5) % 55 + 3 ))
set -- "Ajoute le papier doré" "Range les rubans par couleur" "Huile les engrenages" "Met à jour le journal" \
       "Simplifie le calcul des rubans" "Nettoie les commentaires" "Ajoute les paquets ronds" "Vérifie les nœuds"

i=0
while [ $i -lt 60 ]; do
  {
    echo '#!/bin/sh'
    echo '# La machine à emballer : combien de rubans pour deux piles de paquets ?'
    echo "# Révision $i"
    if [ $i -ge $travaux ] && [ $i -le $((travaux + 2)) ]; then
      echo 'if [ "$1" -gt 0 ]; then   # Lutin Distrait n'"'"'a pas fini sa ligne'
    fi
    if [ $i -ge $fautif ]; then echo 'echo $(( $1 * $2 ))'; else echo 'echo $(( $1 + $2 ))'; fi
  } > jouet.sh
  echo "Dernier passage : révision $i" > journal.txt
  n=$(( (i * 7 + seed) % 8 + 1 ))
  eval "msg=\${$n}"
  [ $i -ge $travaux ] && [ $i -le $((travaux + 2)) ] && msg="WIP"
  git add -A
  GIT_AUTHOR_DATE="2026-12-01T08:00:00+01:00" GIT_COMMITTER_DATE="2026-12-01T08:00:00+01:00" \
    git commit -q -m "$msg"
  [ $i -eq 2 ] && git tag v1.0
  i=$((i + 1))
done

echo "Dépôt prêt dans $dir : 60 commits, le bon porte le tag v1.0."
echo "Essaie : ./verifier.sh dans le dépôt, puis ./trouve.sh $dir v1.0"
