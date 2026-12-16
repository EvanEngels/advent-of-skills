/* Day 16: included before the participant's inventaire.c (-include compte.h) to count its allocations
 * and make one of them fail on demand. */
#ifndef COMPTE_H
#define COMPTE_H
#include <stdlib.h>
#include <string.h>

void *compte_malloc(size_t n);
void *compte_calloc(size_t n, size_t taille);
void *compte_realloc(void *p, size_t n);
void compte_free(void *p);
char *compte_strdup(const char *s);
char *compte_strndup(const char *s, size_t n);

#undef malloc
#undef calloc
#undef realloc
#undef free
#undef strdup
#undef strndup
#define malloc(n) compte_malloc(n)
#define calloc(n, t) compte_calloc(n, t)
#define realloc(p, n) compte_realloc(p, n)
#define free(p) compte_free(p)
#define strdup(s) compte_strdup(s)
#define strndup(s, n) compte_strndup(s, n)
#endif
