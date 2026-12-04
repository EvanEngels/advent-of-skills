// Jour 4 — un wc de Noël. Point de départ : remplis les TODO.
//
//	go run . neige.txt
//	go run . -l -w neige.txt
//	cat neige.txt | go run .
package main

import (
	"flag"
	"fmt"
)

func main() {
	showLines := flag.Bool("l", false, "affiche le nombre de lignes")
	// TODO : les options -w (mots) et -c (octets).
	flag.Parse()

	// TODO : sans option, on affiche les trois nombres.

	// TODO : s'il y a un fichier en argument (flag.Args()), l'ouvrir ; sinon, lire l'entrée standard.

	// TODO : compter les lignes, les mots et les octets.

	// TODO : afficher les nombres demandés, toujours dans l'ordre lignes, mots, octets,
	// séparés par un espace, puis le nom du fichier s'il y en a un.

	fmt.Println("lignes demandées :", *showLines, "— fichiers :", flag.Args())
}
