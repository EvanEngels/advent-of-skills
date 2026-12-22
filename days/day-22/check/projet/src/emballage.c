#include <stdio.h>

#include "config.h"
#include "emballage.h"

void emballer(const char *nom) { printf("%s[%s]%s\n", RUBAN, nom, RUBAN); }
