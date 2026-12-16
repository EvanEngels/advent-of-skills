/* Jour 16 — un petit programme pour essayer ton inventaire :
 *   cc -std=c17 -Wall -Wextra -g -fsanitize=address,undefined essai.c inventaire.c -o essai && ./essai
 */
#include <stdio.h>

#include "inventaire.h"

static void affiche(const char *nom, long quantite, void *contexte) {
    (void)contexte;
    printf("  %-12s %ld\n", nom, quantite);
}

int main(void) {
    Inventaire *inv = inventaire_cree();
    if (inv == NULL) {
        fprintf(stderr, "plus de mémoire\n");
        return 1;
    }
    inventaire_ajoute(inv, "luge", 3);
    inventaire_ajoute(inv, "vélo", 2);
    inventaire_ajoute(inv, "luge", 4);
    inventaire_ajoute(inv, "toupie", 1);
    inventaire_ajoute(inv, "toupie", -1);
    printf("%zu jouets différents, %ld luges :\n", inventaire_taille(inv), inventaire_quantite(inv, "luge"));
    inventaire_parcourt(inv, affiche, NULL);
    inventaire_detruit(inv);
    return 0;
}
