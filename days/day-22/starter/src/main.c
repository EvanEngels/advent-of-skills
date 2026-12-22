#include <stdio.h>
#include <string.h>

#include "emballage.h"
#include "stock.h"

int main(int argc, char **argv) {
    int total = prix_total(STOCK, TAILLE_STOCK);
    if (argc > 1 && strcmp(argv[1], "--test") == 0) {
        puts(total == 5000 ? "tests : ok" : "tests : le total est faux");
        return total == 5000 ? 0 : 1;
    }
    for (int i = 0; i < TAILLE_STOCK; i++) emballer(STOCK[i].nom);
    printf("Total : %d.%02d euros\n", total / 100, total % 100);
    return 0;
}
