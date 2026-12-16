/* Jour 16 — l'inventaire de l'atelier : une table de hachage, écrite à la main.
 * Les règles de chaque fonction sont dans inventaire.h et dans le README. */
#include "inventaire.h"

#include <stdlib.h>
#include <string.h>

/* TODO : une entrée de la table (le nom copié, la quantité, l'entrée suivante du même seau…). */

struct Inventaire {
    /* TODO : le tableau de seaux, sa capacité, le nombre de jouets. */
    size_t taille;
};

Inventaire *inventaire_cree(void) {
    /* TODO : allouer l'inventaire et ses seaux. */
    return calloc(1, sizeof(Inventaire));
}

void inventaire_detruit(Inventaire *inv) {
    /* TODO : libérer chaque entrée, chaque nom, puis les seaux. */
    free(inv);
}

long inventaire_ajoute(Inventaire *inv, const char *nom, long quantite) {
    /* TODO */
    (void)inv;
    (void)nom;
    (void)quantite;
    return -1;
}

long inventaire_quantite(const Inventaire *inv, const char *nom) {
    /* TODO */
    (void)inv;
    (void)nom;
    return 0;
}

int inventaire_retire(Inventaire *inv, const char *nom) {
    /* TODO */
    (void)inv;
    (void)nom;
    return 0;
}

size_t inventaire_taille(const Inventaire *inv) {
    return inv->taille;
}

void inventaire_parcourt(const Inventaire *inv, void (*visite)(const char *nom, long quantite, void *contexte),
                         void *contexte) {
    /* TODO */
    (void)inv;
    (void)visite;
    (void)contexte;
}
