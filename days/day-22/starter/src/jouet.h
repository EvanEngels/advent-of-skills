#ifndef JOUET_H
#define JOUET_H

typedef struct {
    const char *nom;
    int prix; /* en centimes */
} Jouet;

int prix_total(const Jouet *jouets, int nombre);

#endif
