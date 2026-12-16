/* Day 16 tests. One binary, two roles:
 *   verif --un <test>                  runs one test in this process and prints "@@OK" if it passes;
 *   verif <warnings-file> <fast-binary> runs every test, each in its own child process with a time limit,
 *                                      and prints the results. The speed test runs in <fast-binary>,
 *                                      built with -O2 and without sanitizers.
 * Built with AddressSanitizer + UBSan, and linked with compte.c, which counts the participant's allocations.
 */
#define _GNU_SOURCE
#include <errno.h>
#include <signal.h>
#include <stdarg.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#include "inventaire.h"

extern long compte_vivantes, compte_allocations, compte_echec_dans;

static int echecs = 0;

static void echec(const char *format, ...) {
    if (echecs++ >= 8) {
        return;
    }
    va_list args;
    va_start(args, format);
    vprintf(format, args);
    va_end(args);
    printf("\n");
}

#define VERIFIE(cond, ...)      \
    do {                        \
        if (!(cond)) {          \
            echec(__VA_ARGS__); \
        }                       \
    } while (0)

static Inventaire *nouveau(void) {
    Inventaire *inv = inventaire_cree();
    if (inv == NULL) {
        printf("inventaire_cree() renvoie NULL alors qu'il reste de la mémoire\n");
        fflush(stdout);
        exit(1);
    }
    return inv;
}

/* ---------- tests ---------- */

static void t_bases(void) {
    Inventaire *inv = nouveau();
    VERIFIE(inventaire_taille(inv) == 0, "un inventaire neuf : taille %zu, il fallait 0", inventaire_taille(inv));
    VERIFIE(inventaire_quantite(inv, "luge") == 0, "un jouet absent : quantité %ld, il fallait 0", inventaire_quantite(inv, "luge"));
    long r = inventaire_ajoute(inv, "luge", 3);
    VERIFIE(r == 3, "inventaire_ajoute(\"luge\", 3) sur un inventaire vide renvoie %ld, il fallait 3", r);
    r = inventaire_ajoute(inv, "luge", 4);
    VERIFIE(r == 7, "puis inventaire_ajoute(\"luge\", 4) renvoie %ld, il fallait 7", r);
    r = inventaire_ajoute(inv, "vélo", 1);
    VERIFIE(r == 1, "inventaire_ajoute(\"vélo\", 1) renvoie %ld, il fallait 1", r);
    VERIFIE(inventaire_quantite(inv, "luge") == 7, "quantité de « luge » : %ld, il fallait 7", inventaire_quantite(inv, "luge"));
    VERIFIE(inventaire_quantite(inv, "vélo") == 1, "quantité de « vélo » : %ld, il fallait 1", inventaire_quantite(inv, "vélo"));
    VERIFIE(inventaire_quantite(inv, "toupie") == 0, "quantité de « toupie », jamais ajoutée : %ld, il fallait 0",
            inventaire_quantite(inv, "toupie"));
    VERIFIE(inventaire_taille(inv) == 2, "après luge, luge, vélo : taille %zu, il fallait 2 jouets différents",
            inventaire_taille(inv));
    r = inventaire_ajoute(inv, "luge", 2000000000L);
    VERIFIE(r == 2000000007L, "inventaire_ajoute(\"luge\", 2000000000) renvoie %ld, il fallait 2000000007 (un long)", r);
    inventaire_detruit(inv);
    inventaire_detruit(NULL);
}

static void t_copie(void) {
    Inventaire *inv = nouveau();
    char tampon[32];
    strcpy(tampon, "train");
    inventaire_ajoute(inv, tampon, 5);
    strcpy(tampon, "poupée");
    inventaire_ajoute(inv, tampon, 2);
    VERIFIE(inventaire_quantite(inv, "train") == 5,
            "le même tampon sert pour « train » puis « poupée » : « train » vaut %ld, il fallait 5. L'inventaire doit garder sa copie du nom.",
            inventaire_quantite(inv, "train"));
    VERIFIE(inventaire_quantite(inv, "poupée") == 2, "« poupée » vaut %ld, il fallait 2", inventaire_quantite(inv, "poupée"));
    char *tas = strdup("cerf-volant");
    inventaire_ajoute(inv, tas, 9);
    memset(tas, 'x', strlen(tas));
    free(tas);
    VERIFIE(inventaire_quantite(inv, "cerf-volant") == 9, "le nom « cerf-volant » a été libéré par l'appelant : il vaut %ld, il fallait 9",
            inventaire_quantite(inv, "cerf-volant"));
    VERIFIE(inventaire_taille(inv) == 3, "taille %zu, il fallait 3", inventaire_taille(inv));
    inventaire_detruit(inv);
}

static void t_retire(void) {
    Inventaire *inv = nouveau();
    inventaire_ajoute(inv, "luge", 3);
    inventaire_ajoute(inv, "vélo", 2);
    inventaire_ajoute(inv, "livre", 1);
    int r = inventaire_retire(inv, "vélo");
    VERIFIE(r == 1, "inventaire_retire(\"vélo\") d'un jouet présent renvoie %d, il fallait 1", r);
    VERIFIE(inventaire_quantite(inv, "vélo") == 0, "après le retrait, « vélo » vaut %ld, il fallait 0", inventaire_quantite(inv, "vélo"));
    VERIFIE(inventaire_taille(inv) == 2, "après le retrait d'un jouet sur 3 : taille %zu, il fallait 2", inventaire_taille(inv));
    r = inventaire_retire(inv, "vélo");
    VERIFIE(r == 0, "retirer « vélo » une deuxième fois renvoie %d, il fallait 0", r);
    VERIFIE(inventaire_retire(inv, "toupie") == 0, "retirer un jouet jamais ajouté doit renvoyer 0");
    VERIFIE(inventaire_taille(inv) == 2, "taille %zu, il fallait 2", inventaire_taille(inv));

    long q = inventaire_ajoute(inv, "luge", -1);
    VERIFIE(q == 2, "inventaire_ajoute(\"luge\", -1) sur 3 luges renvoie %ld, il fallait 2", q);
    q = inventaire_ajoute(inv, "luge", -2);
    VERIFIE(q == 0, "inventaire_ajoute(\"luge\", -2) sur 2 luges renvoie %ld, il fallait 0", q);
    VERIFIE(inventaire_taille(inv) == 1, "une quantité tombée à 0 retire le jouet : taille %zu, il fallait 1", inventaire_taille(inv));
    q = inventaire_ajoute(inv, "livre", -5);
    VERIFIE(q == 0, "inventaire_ajoute(\"livre\", -5) sur 1 livre renvoie %ld, il fallait 0 (le jouet disparaît)", q);
    VERIFIE(inventaire_taille(inv) == 0, "taille %zu, il fallait 0", inventaire_taille(inv));
    q = inventaire_ajoute(inv, "toupie", -4);
    VERIFIE(q == 0 && inventaire_taille(inv) == 0,
            "inventaire_ajoute(\"toupie\", -4) sur un jouet absent renvoie %ld avec une taille %zu : il fallait 0, sans créer le jouet",
            q, inventaire_taille(inv));
    q = inventaire_ajoute(inv, "toupie", 0);
    VERIFIE(q == 0 && inventaire_taille(inv) == 0, "inventaire_ajoute(\"toupie\", 0) ne doit pas créer de jouet (taille %zu)",
            inventaire_taille(inv));
    q = inventaire_ajoute(inv, "luge", 6);
    VERIFIE(q == 6, "une luge retirée puis rajoutée (6) : %ld, il fallait 6", q);
    inventaire_detruit(inv);
}

static void t_noms(void) {
    Inventaire *inv = nouveau();
    const char *noms[] = {"ab", "ba", "train", "train électrique", "train électrique ", "", "Luge", "luge",
                          "ÉTOILE", "étoile", "a", "aa", "aaa", "Ab", "bA", "abc", "acb", "bac", "bca", "cab", "cba"};
    size_t n = sizeof noms / sizeof *noms;
    char *long_nom = malloc(10001);
    memset(long_nom, 'z', 10000);
    long_nom[10000] = '\0';
    for (size_t i = 0; i < n; i++) {
        inventaire_ajoute(inv, noms[i], (long)i + 1);
    }
    inventaire_ajoute(inv, long_nom, 42);
    for (size_t i = 0; i < n; i++) {
        long q = inventaire_quantite(inv, noms[i]);
        VERIFIE(q == (long)i + 1, "« %s » vaut %ld, il fallait %zu", noms[i], q, i + 1);
    }
    VERIFIE(inventaire_quantite(inv, long_nom) == 42, "un nom de 10 000 caractères vaut %ld, il fallait 42",
            inventaire_quantite(inv, long_nom));
    long_nom[9999] = '\0';
    VERIFIE(inventaire_quantite(inv, long_nom) == 0, "un nom de 9 999 « z » ne doit pas se confondre avec celui de 10 000");
    VERIFIE(inventaire_taille(inv) == n + 1, "taille %zu, il fallait %zu", inventaire_taille(inv), n + 1);
    free(long_nom);
    inventaire_detruit(inv);
}

typedef struct {
    int vus[64];
    long quantites[64];
    int inconnus;
    int appels;
} Visite;

static void visite(const char *nom, long quantite, void *contexte) {
    Visite *v = contexte;
    v->appels++;
    int i;
    if (sscanf(nom, "jouet-%d", &i) != 1 || i < 0 || i >= 64) {
        v->inconnus++;
        return;
    }
    v->vus[i]++;
    v->quantites[i] = quantite;
}

static void t_parcourt(void) {
    Inventaire *inv = nouveau();
    Visite v = {0};
    inventaire_parcourt(inv, visite, &v);
    VERIFIE(v.appels == 0, "parcourir un inventaire vide appelle visite %d fois", v.appels);
    char nom[32];
    for (int i = 0; i < 64; i++) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        inventaire_ajoute(inv, nom, i + 10);
    }
    for (int i = 0; i < 64; i += 4) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        inventaire_retire(inv, nom);
    }
    inventaire_parcourt(inv, visite, &v);
    VERIFIE(v.inconnus == 0, "visite a reçu %d noms qui ne sont pas dans l'inventaire", v.inconnus);
    for (int i = 0; i < 64; i++) {
        int attendu = i % 4 == 0 ? 0 : 1;
        VERIFIE(v.vus[i] == attendu, "« jouet-%d » visité %d fois, il fallait %d", i, v.vus[i], attendu);
        if (attendu && v.vus[i] == 1) {
            VERIFIE(v.quantites[i] == i + 10, "« jouet-%d » visité avec la quantité %ld, il fallait %d", i, v.quantites[i], i + 10);
        }
    }
    inventaire_detruit(inv);
}

static void t_grand(void) {
    enum { N = 100000 };
    Inventaire *inv = nouveau();
    char nom[48];
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet n°%d", i);
        long r = inventaire_ajoute(inv, nom, i % 7 + 1);
        if (r != i % 7 + 1) {
            echec("le %d-ième ajout (« %s ») renvoie %ld, il fallait %d", i + 1, nom, r, i % 7 + 1);
            break;
        }
    }
    VERIFIE(inventaire_taille(inv) == N, "après %d ajouts : taille %zu", N, inventaire_taille(inv));
    int faux = 0;
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet n°%d", i);
        long q = inventaire_quantite(inv, nom);
        if (q != i % 7 + 1 && faux++ < 3) {
            echec("« %s » vaut %ld, il fallait %d (perdu en agrandissant la table ?)", nom, q, i % 7 + 1);
        }
    }
    for (int i = 0; i < N; i += 2) {
        snprintf(nom, sizeof nom, "jouet n°%d", i);
        if (inventaire_retire(inv, nom) != 1 && faux++ < 3) {
            echec("inventaire_retire(\"%s\") ne trouve pas le jouet", nom);
        }
    }
    VERIFIE(inventaire_taille(inv) == N / 2, "après avoir retiré la moitié : taille %zu, il fallait %d", inventaire_taille(inv), N / 2);
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet n°%d", i);
        long q = inventaire_quantite(inv, nom);
        long attendu = i % 2 == 0 ? 0 : i % 7 + 1;
        if (q != attendu && faux++ < 3) {
            echec("après les retraits, « %s » vaut %ld, il fallait %ld", nom, q, attendu);
        }
    }
    inventaire_detruit(inv);
}

static void t_fuite(void) {
    long avant = compte_vivantes;
    Inventaire *inv = nouveau();
    char nom[48];
    for (int i = 0; i < 5000; i++) {
        snprintf(nom, sizeof nom, "renne %d", i);
        inventaire_ajoute(inv, nom, 2);
    }
    for (int i = 0; i < 5000; i += 3) {
        snprintf(nom, sizeof nom, "renne %d", i);
        inventaire_retire(inv, nom);
    }
    for (int i = 1; i < 5000; i += 3) {
        snprintf(nom, sizeof nom, "renne %d", i);
        inventaire_ajoute(inv, nom, -2);
    }
    inventaire_ajoute(inv, "renne 2", -1);
    inventaire_quantite(inv, "renne 2");
    VERIFIE(inventaire_taille(inv) == 1666 && inventaire_quantite(inv, "renne 2") == 1,
            "5000 rennes ajoutés, puis 3334 retirés : taille %zu, il fallait 1666", inventaire_taille(inv));
    long pendant = compte_vivantes - avant;
    inventaire_detruit(inv);
    long reste = compte_vivantes - avant;
    if (reste > 0) {
        echec("après inventaire_detruit, %ld allocations ne sont pas libérées (sur %ld juste avant) : chaque malloc a "
              "besoin de son free. Pense aux noms copiés, aux jouets retirés et au tableau de la table.",
              reste, pendant);
    } else if (reste < 0) {
        echec("%ld free de trop : un pointeur libéré deux fois ?", -reste);
    }
}

static void t_memoire(void) {
    enum { N = 40 };
    char noms[N][16];
    for (int i = 0; i < N; i++) {
        snprintf(noms[i], sizeof noms[i], "lutin-%d", i);
    }
    int vu_echec = 0;
    Inventaire *temoin = nouveau();
    for (int i = 0; i < N; i++) {
        long r = inventaire_ajoute(temoin, noms[i], i + 1);
        if (r != i + 1) {
            echec("sans aucun échec d'allocation, inventaire_ajoute(\"%s\", %d) renvoie %ld", noms[i], i + 1, r);
            break;
        }
    }
    inventaire_detruit(temoin);
    for (long k = 0; k < 200 && echecs == 0; k++) {
        long avant = compte_vivantes;
        long debut = compte_allocations;
        compte_echec_dans = k;
        Inventaire *inv = inventaire_cree();
        if (inv == NULL) {
            vu_echec = 1;
            VERIFIE(compte_vivantes == avant, "inventaire_cree a renvoyé NULL (allocation n°%ld ratée) mais garde %ld allocations",
                    k + 1, compte_vivantes - avant);
            compte_echec_dans = -1;
            continue;
        }
        size_t presents = 0;
        for (int i = 0; i < N; i++) {
            long r = inventaire_ajoute(inv, noms[i], i + 1);
            if (r == -1) {
                vu_echec = 1;
                VERIFIE(inventaire_quantite(inv, noms[i]) == 0,
                        "inventaire_ajoute(\"%s\") a renvoyé -1, mais le jouet est quand même là", noms[i]);
                VERIFIE(inventaire_taille(inv) == presents, "après un -1, la taille passe de %zu à %zu", presents,
                        inventaire_taille(inv));
            } else if (r != i + 1) {
                echec("inventaire_ajoute(\"%s\", %d) renvoie %ld (allocation n°%ld ratée plus tôt)", noms[i], i + 1, r, k + 1);
            } else {
                presents++;
            }
        }
        compte_echec_dans = -1;
        VERIFIE(inventaire_taille(inv) == presents, "allocation n°%ld ratée : taille %zu, mais %zu ajouts ont réussi", k + 1,
                inventaire_taille(inv), presents);
        for (int i = 0; i < N; i++) {
            long q = inventaire_quantite(inv, noms[i]);
            VERIFIE(q == 0 || q == i + 1, "allocation n°%ld ratée : « %s » vaut %ld", k + 1, noms[i], q);
        }
        inventaire_detruit(inv);
        VERIFIE(compte_vivantes == avant, "allocation n°%ld ratée : %ld allocations jamais libérées ensuite", k + 1,
                compte_vivantes - avant);
        if (compte_allocations - debut <= k) {
            break; /* every allocation of this scenario has failed once */
        }
    }
    VERIFIE(vu_echec, "aucun échec d'allocation n'a été vu : inventaire.c alloue-t-il avec malloc, calloc ou realloc ?");
}

static double maintenant(void) {
    struct timespec t;
    clock_gettime(CLOCK_MONOTONIC, &t);
    return (double)t.tv_sec + (double)t.tv_nsec / 1e9;
}

static void t_rapide(void) {
    enum { N = 1000000 };
    double debut = maintenant();
    Inventaire *inv = nouveau();
    char nom[32];
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        inventaire_ajoute(inv, nom, 1);
    }
    int faux = 0;
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        faux += inventaire_quantite(inv, nom) != 1;
    }
    for (int i = 0; i < N; i += 2) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        inventaire_retire(inv, nom);
    }
    for (int i = 0; i < N; i++) {
        snprintf(nom, sizeof nom, "jouet-%d", i);
        faux += inventaire_ajoute(inv, nom, 2) != (i % 2 ? 3 : 2);
    }
    size_t taille = inventaire_taille(inv);
    inventaire_detruit(inv);
    double duree = maintenant() - debut;
    VERIFIE(faux == 0 && taille == N, "%d résultats faux sur 3 500 000 opérations (taille finale %zu)", faux, taille);
    VERIFIE(duree < 4.0,
            "3 500 000 opérations sur 1 000 000 de jouets en %.1f s : il faut moins de 4 s. Une table qui ne s'agrandit "
            "pas, ou une fonction de hachage qui donne souvent la même valeur, crée de longues chaînes à parcourir.",
            duree);
}

/* ---------- orchestration ---------- */

typedef struct {
    const char *id, *nom;
    void (*fn)(void);
    int limite; /* seconds */
    int rapide; /* run in the -O2 binary */
} Test;

static const Test TESTS[] = {
    {"bases", "ajouter, lire, compter : les bases", t_bases, 20, 0},
    {"copie", "le nom est copié : l'appelant peut réutiliser son tampon", t_copie, 20, 0},
    {"retire", "retirer, et une quantité qui tombe à 0", t_retire, 20, 0},
    {"noms", "des noms qui se ressemblent : anagrammes, préfixes, accents, 10 000 caractères", t_noms, 20, 0},
    {"parcourt", "parcourir l'inventaire : chaque jouet une fois", t_parcourt, 20, 0},
    {"grand", "100 000 jouets : la table s'agrandit sans rien perdre", t_grand, 60, 0},
    {"fuite", "aucune fuite : inventaire_detruit libère tout", t_fuite, 20, 0},
    {"memoire", "plus de mémoire : -1, et l'inventaire reste intact", t_memoire, 60, 0},
    {"rapide", "1 000 000 de jouets, 3 500 000 opérations en moins de 4 s", t_rapide, 30, 1},
};
enum { NB = sizeof TESTS / sizeof *TESTS };

static int un(const char *id) {
    for (int i = 0; i < NB; i++) {
        if (strcmp(TESTS[i].id, id) == 0) {
            setvbuf(stdout, NULL, _IOLBF, 0);
            TESTS[i].fn();
            if (echecs == 0) {
                printf("@@OK\n");
            } else if (echecs > 8) {
                printf("… et %d autres problèmes\n", echecs - 8);
            }
            return 0;
        }
    }
    fprintf(stderr, "unknown test %s\n", id);
    return 2;
}

/* Runs `bin --un id` with a time limit, collecting its stdout and stderr. */
static char *lance(const char *bin, const Test *t, int *statut) {
    int tube[2];
    if (pipe(tube) != 0) {
        perror("pipe");
        exit(2);
    }
    pid_t pid = fork();
    if (pid == 0) {
        dup2(tube[1], 1);
        dup2(tube[1], 2);
        close(tube[0]);
        close(tube[1]);
        alarm((unsigned)t->limite);
        execl(bin, bin, "--un", t->id, (char *)NULL);
        _exit(127);
    }
    close(tube[1]);
    size_t taille = 0, cap = 4096;
    char *sortie = malloc(cap);
    ssize_t n;
    while ((n = read(tube[0], sortie + taille, cap - taille - 1)) > 0 || (n < 0 && errno == EINTR)) {
        if (n < 0) {
            continue;
        }
        taille += (size_t)n;
        if (cap - taille < 1024) {
            cap *= 2;
            sortie = realloc(sortie, cap);
        }
    }
    sortie[taille] = '\0';
    close(tube[0]);
    waitpid(pid, statut, 0);
    return sortie;
}

static void indente(const char *texte, int max_lignes) {
    int lignes = 0;
    for (const char *p = texte; *p && lignes < max_lignes; lignes++) {
        const char *fin = strchr(p, '\n');
        size_t l = fin ? (size_t)(fin - p) : strlen(p);
        printf("  %.*s\n", (int)l, p);
        p = fin ? fin + 1 : p + l;
    }
}

/* Keeps the useful lines of a sanitizer report: what happened, and where in inventaire.c. */
static void rapport_sanitizer(const char *sortie) {
    int gardees = 0;
    for (const char *p = sortie; *p && gardees < 14;) {
        const char *fin = strchr(p, '\n');
        size_t l = fin ? (size_t)(fin - p) : strlen(p);
        char ligne[512];
        snprintf(ligne, sizeof ligne, "%.*s", (int)(l < 500 ? l : 500), p);
        if (strstr(ligne, "ERROR: AddressSanitizer") || strstr(ligne, "runtime error:") || strstr(ligne, "SUMMARY:") ||
            strstr(ligne, "inventaire.c:") || strstr(ligne, "is located") || strstr(ligne, "freed by thread") ||
            strstr(ligne, "previously allocated by") || strstr(ligne, "allocated by thread") || strstr(ligne, "READ of size") ||
            strstr(ligne, "WRITE of size")) {
            const char *debut = ligne;
            while (*debut == ' ') {
                debut++;
            }
            printf("    %s\n", debut);
            gardees++;
        }
        p = fin ? fin + 1 : p + l;
    }
}

static int reussis = 0, rates = 0, sautes = 0;

static void resultat(const char *nom, const char *probleme) {
    if (probleme == NULL) {
        reussis++;
        printf("✔ %s\n", nom);
    } else {
        rates++;
        printf("✖ %s\n", nom);
        indente(probleme, 30);
    }
}

static char *lis(const char *chemin) {
    FILE *f = fopen(chemin, "r");
    if (f == NULL) {
        return NULL;
    }
    static char texte[8192];
    size_t n = fread(texte, 1, sizeof texte - 1, f);
    texte[n] = '\0';
    fclose(f);
    return texte;
}

static void fin(void) {
    printf("ℹ tests %d\n", NB + 2);
    printf("ℹ pass %d\n", reussis);
    printf("ℹ fail %d\n", rates);
    printf("ℹ skipped %d\n", sautes);
}

int main(int argc, char **argv) {
    if (argc == 3 && strcmp(argv[1], "--un") == 0) {
        return un(argv[2]);
    }
    if (argc == 3 && strcmp(argv[1], "--pas-compile") == 0) {
        /* the participant's file did not compile: argv[2] holds the compiler's errors */
        char *erreurs = lis(argv[2]);
        printf("✖ inventaire.c compile\n");
        rates++;
        indente(erreurs ? erreurs : "", 20);
        printf("﹣ sans avertissement : -Wall -Wextra -pedantic # SKIP inventaire.c ne compile pas\n");
        sautes++;
        for (int i = 0; i < NB; i++) {
            printf("﹣ %s # SKIP inventaire.c ne compile pas\n", TESTS[i].nom);
            sautes++;
        }
        fin();
        return 1;
    }
    if (argc != 3) {
        fprintf(stderr, "Usage: verif <warnings-file> <fast-binary> | verif --un <test>\n");
        return 2;
    }
    resultat("inventaire.c compile", NULL);
    char *avertissements = lis(argv[1]);
    if (avertissements != NULL && avertissements[0] != '\0') {
        char texte[8300];
        snprintf(texte, sizeof texte, "Le compilateur prévient (gcc -std=c17 -Wall -Wextra -pedantic) :\n%s", avertissements);
        resultat("sans avertissement : -Wall -Wextra -pedantic", texte);
    } else {
        resultat("sans avertissement : -Wall -Wextra -pedantic", NULL);
    }
    fflush(stdout);

    for (int i = 0; i < NB; i++) {
        const Test *t = &TESTS[i];
        int statut = 0;
        char *sortie = lance(t->rapide ? argv[2] : argv[0], t, &statut);
        char *ok = strstr(sortie, "@@OK\n");
        int sanitizer = strstr(sortie, "ERROR: AddressSanitizer") != NULL || strstr(sortie, "runtime error:") != NULL;
        if (ok != NULL && ok[5] == '\0' && WIFEXITED(statut) && WEXITSTATUS(statut) == 0) {
            resultat(t->nom, NULL);
        } else if (sanitizer) {
            printf("✖ %s\n", t->nom);
            rates++;
            printf("  AddressSanitizer a arrêté le programme sur une erreur mémoire :\n");
            rapport_sanitizer(sortie);
        } else if (WIFSIGNALED(statut) && WTERMSIG(statut) == SIGALRM) {
            char texte[256];
            snprintf(texte, sizeof texte, "Le test tourne encore après %d s : une boucle infinie, ou des chaînes très longues ?",
                     t->limite);
            resultat(t->nom, texte);
        } else if (WIFSIGNALED(statut)) {
            char texte[4500];
            snprintf(texte, sizeof texte, "Le programme s'est arrêté net (signal %d, %s)%s\n%.4000s", WTERMSIG(statut),
                     strsignal(WTERMSIG(statut)),
                     WTERMSIG(statut) == SIGSEGV ? " : un pointeur NULL ou invalide déréférencé ?" : "", sortie);
            resultat(t->nom, texte);
        } else {
            resultat(t->nom, sortie[0] ? sortie : "Le test a échoué sans message.");
        }
        free(sortie);
        fflush(stdout);
    }
    fin();
    return rates > 0;
}
