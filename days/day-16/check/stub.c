/* Day 16: stands in for inventaire.c when it does not compile, so the tests can still report it. */
#include <stdlib.h>
#include "inventaire.h"
Inventaire *inventaire_cree(void) { abort(); }
void inventaire_detruit(Inventaire *inv) { (void)inv; abort(); }
long inventaire_ajoute(Inventaire *inv, const char *nom, long q) { (void)inv; (void)nom; (void)q; abort(); }
long inventaire_quantite(const Inventaire *inv, const char *nom) { (void)inv; (void)nom; abort(); }
int inventaire_retire(Inventaire *inv, const char *nom) { (void)inv; (void)nom; abort(); }
size_t inventaire_taille(const Inventaire *inv) { (void)inv; abort(); }
void inventaire_parcourt(const Inventaire *inv, void (*v)(const char *, long, void *), void *c) { (void)inv; (void)v; (void)c; abort(); }
