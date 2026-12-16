/* Day 16: the allocation counter behind compte.h. */
#include <stdlib.h>
#include <string.h>

long compte_vivantes = 0;    /* allocations not freed yet */
long compte_allocations = 0; /* allocations attempted since the start */
long compte_echec_dans = -1; /* the allocation that fails: 0 = the next one, -1 = none */

static int echoue(void) {
    compte_allocations++;
    if (compte_echec_dans < 0) {
        return 0;
    }
    if (compte_echec_dans == 0) {
        compte_echec_dans = -1;
        return 1;
    }
    compte_echec_dans--;
    return 0;
}

void *compte_malloc(size_t n) {
    if (echoue()) {
        return NULL;
    }
    void *p = malloc(n);
    if (p != NULL) {
        compte_vivantes++;
    }
    return p;
}

void *compte_calloc(size_t n, size_t taille) {
    if (echoue()) {
        return NULL;
    }
    void *p = calloc(n, taille);
    if (p != NULL) {
        compte_vivantes++;
    }
    return p;
}

void *compte_realloc(void *p, size_t n) {
    if (echoue()) {
        return NULL;
    }
    void *q = realloc(p, n);
    if (q != NULL && p == NULL) {
        compte_vivantes++;
    }
    return q;
}

void compte_free(void *p) {
    if (p != NULL) {
        compte_vivantes--;
    }
    free(p);
}

char *compte_strdup(const char *s) {
    size_t n = strlen(s) + 1;
    char *p = compte_malloc(n);
    if (p != NULL) {
        memcpy(p, s, n);
    }
    return p;
}

char *compte_strndup(const char *s, size_t n) {
    size_t l = strnlen(s, n);
    char *p = compte_malloc(l + 1);
    if (p != NULL) {
        memcpy(p, s, l);
        p[l] = '\0';
    }
    return p;
}
