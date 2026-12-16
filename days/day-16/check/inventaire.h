/* Jour 16 — l'inventaire de l'atelier : une table de hachage de jouets → quantités.
 * Ne modifie pas ce fichier : les tests utilisent leur propre copie. */
#ifndef INVENTAIRE_H
#define INVENTAIRE_H

#include <stddef.h>

typedef struct Inventaire Inventaire;

/* Un inventaire vide, ou NULL s'il n'y a plus de mémoire. */
Inventaire *inventaire_cree(void);

/* Libère l'inventaire et tout ce qu'il contient. Ne fait rien si inv vaut NULL. */
void inventaire_detruit(Inventaire *inv);

/* Ajoute `quantite` (qui peut être négative) au jouet `nom`, et renvoie sa nouvelle quantité.
 * Le jouet est créé s'il n'existe pas ; si sa nouvelle quantité est inférieure ou égale à 0, il disparaît
 * de l'inventaire et la fonction renvoie 0. L'inventaire garde sa propre copie de `nom`.
 * S'il n'y a plus de mémoire : renvoie -1, et l'inventaire est exactement comme avant l'appel. */
long inventaire_ajoute(Inventaire *inv, const char *nom, long quantite);

/* La quantité du jouet, ou 0 s'il n'est pas dans l'inventaire. */
long inventaire_quantite(const Inventaire *inv, const char *nom);

/* Retire le jouet de l'inventaire : 1 s'il y était, 0 sinon. */
int inventaire_retire(Inventaire *inv, const char *nom);

/* Le nombre de jouets différents dans l'inventaire. */
size_t inventaire_taille(const Inventaire *inv);

/* Appelle visite(nom, quantite, contexte) une fois pour chaque jouet, dans n'importe quel ordre.
 * visite ne doit pas modifier l'inventaire. */
void inventaire_parcourt(const Inventaire *inv, void (*visite)(const char *nom, long quantite, void *contexte),
                         void *contexte);

#endif
