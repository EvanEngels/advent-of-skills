#include "jouet.h"

int prix_total(const Jouet *jouets, int nombre) {
    int total = 0;
    for (int i = 0; i < nombre; i++) total += jouets[i].prix;
    return total;
}
