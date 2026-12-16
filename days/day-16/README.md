# Jour 16 — L'inventaire de l'atelier

> **Techno :** C · **Difficulté :** ⭐⭐⭐ · **Durée :** ~2 h
> **Skill à la clé :** *Gérer la mémoire en C — écrire une table de hachage à la main (fonction de hachage, collisions, agrandissement), avec `malloc` et `free` sans fuite ni débordement, vérifiée par AddressSanitizer.*

## Pourquoi c'est utile

Les dictionnaires de Python, les `Map` de JavaScript et de Java, les `map` de Go : derrière, il y a une **table de hachage**. C'est la structure de données la plus utilisée au monde, et l'écrire une fois à la main t'apprend pourquoi elle est rapide… et ce qui la rend lente.

En C, rien n'est caché : chaque octet que tu alloues, tu dois le libérer, et une seule case de trop écrase la mémoire de quelqu'un d'autre. C'est aussi là que se trouvent la plupart des failles de sécurité des logiciels système. Aujourd'hui, **AddressSanitizer** surveille chaque accès mémoire de ton code, et les tests font échouer `malloc` exprès pour voir si tu y survis.

## Ce que tu dois faire

L'atelier compte ses jouets par centaines de milliers. Dans `solutions/day-16/<ton-login>/inventaire.c`, implémente les fonctions déclarées dans [`inventaire.h`](starter/inventaire.h) :

```c
Inventaire *inventaire_cree(void);
void        inventaire_detruit(Inventaire *inv);
long        inventaire_ajoute(Inventaire *inv, const char *nom, long quantite);
long        inventaire_quantite(const Inventaire *inv, const char *nom);
int         inventaire_retire(Inventaire *inv, const char *nom);
size_t      inventaire_taille(const Inventaire *inv);
void        inventaire_parcourt(const Inventaire *inv,
                                void (*visite)(const char *nom, long quantite, void *contexte),
                                void *contexte);
```

Tu choisis la structure `struct Inventaire` : c'est tout l'exercice. Une **table de hachage** est attendue : un tableau de « seaux », une fonction qui transforme un nom en numéro de seau, et une façon de gérer deux noms qui tombent dans le même seau.

## Les règles exactes

- **`inventaire_ajoute`** ajoute `quantite` au jouet `nom` et renvoie sa nouvelle quantité. Le jouet est créé s'il n'existe pas. `quantite` peut être négative : si la nouvelle quantité est **inférieure ou égale à 0**, le jouet **disparaît** et la fonction renvoie 0. Un jouet absent avec une quantité ≤ 0 n'est pas créé.
- **Le nom est copié** : l'appelant peut modifier ou libérer son tampon juste après l'appel.
- **`inventaire_quantite`** renvoie 0 pour un jouet absent. **`inventaire_retire`** renvoie 1 si le jouet était là, 0 sinon. **`inventaire_taille`** est le nombre de jouets différents.
- **`inventaire_parcourt`** appelle `visite` exactement une fois par jouet, dans n'importe quel ordre, en lui passant `contexte` tel quel.
- Les noms sont des chaînes C quelconques : vides, avec des accents (UTF-8), de 10 000 caractères. Deux noms différents sont deux jouets différents, même s'ils se ressemblent.
- **La mémoire :**
  - `inventaire_detruit` libère **tout** ce que l'inventaire a alloué, et ne fait rien si on lui passe `NULL` ;
  - aucun accès hors des zones allouées, aucun usage après `free` ;
  - si `malloc`, `calloc` ou `realloc` renvoie `NULL`, `inventaire_cree` renvoie `NULL` et `inventaire_ajoute` renvoie `-1`, **sans fuite**, et l'inventaire reste **exactement comme avant l'appel**.
- **La vitesse :** 1 000 000 de jouets et 3 500 000 opérations en moins de 4 secondes (compilé en `-O2`).
- **Le code compile sans avertissement** avec `gcc -std=c17 -Wall -Wextra -pedantic`.

Seul `inventaire.c` est utilisé : l'en-tête est celui des tests, ne le modifie pas.

## Pour commencer

Le dossier [`starter/`](starter) contient `inventaire.h`, `inventaire.c` (à compléter) et `essai.c`, un petit programme pour essayer.

```bash
mkdir -p solutions/day-16/<ton-login>
```

```bash
cp days/day-16/starter/* solutions/day-16/<ton-login>/
```

```bash
cd solutions/day-16/<ton-login> && cc -std=c17 -Wall -Wextra -g -fsanitize=address,undefined essai.c inventaire.c -o essai && ./essai
```

Il te faut **gcc ou clang**. `-fsanitize=address` marche sur Linux et sur Mac. Sur Windows, passe par WSL ou par Docker.

## Comment c'est testé

Ton `inventaire.c` est compilé deux fois avec le programme de test :

- avec **AddressSanitizer et UBSan**, et un compteur qui suit chaque `malloc`, `calloc`, `realloc`, `free` et `strdup` de ton fichier, et qui peut en faire échouer un sur demande ;
- en **`-O2`**, sans tout ça, pour le test de vitesse.

Chaque test tourne dans son propre processus : un plantage n'emporte que son test.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `inventaire.c` compile avec l'en-tête des tests. |
| Avertissements | Aucun avertissement avec gcc `-Wall -Wextra -pedantic`. |
| Bases | Ajouter, cumuler, lire, compter, un `long` au-delà de 2 milliards, `inventaire_detruit(NULL)`. |
| Copie du nom | Un tampon réutilisé, un nom libéré par l'appelant juste après. |
| Retrait | `inventaire_retire`, et les quantités qui tombent à 0 ou en dessous. |
| Noms | Anagrammes, préfixes, majuscules, accents, nom vide, nom de 10 000 caractères. |
| Parcours | Chaque jouet visité une fois, avec sa quantité, après des retraits. |
| 100 000 jouets | La table s'agrandit plusieurs fois sans rien perdre, puis on en retire la moitié. |
| Fuites | Après `inventaire_detruit`, le compteur d'allocations revient exactement à son point de départ. |
| Plus de mémoire | Chaque allocation, à tour de rôle, échoue : `NULL` ou `-1`, inventaire intact, aucune fuite. |
| Vitesse | 1 000 000 de jouets, 3 500 000 opérations, moins de 4 s. |

Quand AddressSanitizer trouve une erreur, la sortie montre son type, la ligne de ton `inventaire.c` où elle a lieu, et celle où la mémoire a été allouée :

```console
✖ ajouter, lire, compter : les bases
  AddressSanitizer a arrêté le programme sur une erreur mémoire :
    ERROR: AddressSanitizer: heap-buffer-overflow on address 0x6020000000d4 …
    WRITE of size 1 at 0x6020000000d4 thread T0
    #0 0x… in inventaire_ajoute inventaire.c:133
    0x6020000000d4 is located 0 bytes after 4-byte region …
    #2 0x… in inventaire_ajoute inventaire.c:126
```

Ici, 4 octets alloués pour un nom de 4 lettres… et un cinquième écrit pour le `'\0'`.

## Tester

```bash
./scripts/check.sh 16 <ton-login>
```

Les tests officiels tournent avec **gcc** dans Docker. En `--native`, ton compilateur (souvent clang sur Mac) peut afficher d'autres avertissements.

## Indices (sans spoiler)

- **Le chaînage :** chaque seau est une liste chaînée des entrées qui y tombent. Une entrée garde sa copie du nom, sa quantité et un pointeur vers la suivante.
- **La fonction de hachage :** la somme des lettres est une mauvaise idée (« jouet-12 » et « jouet-21 » tombent ensemble). Cherche **FNV-1a** : quatre lignes, et chaque octet compte.
- **Le numéro de seau :** `hache % capacite`, ou `hache & (capacite - 1)` si la capacité est une puissance de 2.
- **Agrandir :** quand il y a plus de jouets que, disons, 3/4 du nombre de seaux, alloue un tableau deux fois plus grand et **replace chaque entrée** : son seau change avec la capacité. Garder le hachage de chaque entrée évite de le recalculer.
- **Copier un nom :** `strlen(nom) + 1` octets, le `+ 1` est pour le `'\0'`. `strdup` le fait pour toi.
- **Retirer d'une liste chaînée** est plus simple avec un pointeur vers le pointeur (`Entree **lien`) : pas de cas particulier pour la tête.
- **Quand `malloc` échoue :** libère ce que tu viens d'allouer dans la même fonction, et ne modifie l'inventaire (taille, seaux) **qu'une fois toutes les allocations réussies**.
- **Tout libérer :** pour chaque `malloc`, demande-toi quel `free` lui répond : dans `inventaire_detruit`, mais aussi quand un jouet est retiré ou tombe à 0.

## Pour aller plus loin (non testé)

- Remplace le chaînage par l'**adressage ouvert** (sondage linéaire) : plus rapide grâce au cache, mais retirer un élément devient délicat.
- Mesure la longueur moyenne et maximale des chaînes après 1 000 000 d'insertions, avec FNV-1a puis avec la somme des lettres.
- Lance ton programme sous **Valgrind** (`valgrind --leak-check=full ./essai`) et compare avec AddressSanitizer.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Table de hachage](https://fr.wikipedia.org/wiki/Table_de_hachage), sur Wikipédia
- [FNV-1a](https://en.wikipedia.org/wiki/Fowler%E2%80%93Noll%E2%80%93Vo_hash_function), la fonction de hachage Fowler–Noll–Vo, en anglais
- [AddressSanitizer](https://github.com/google/sanitizers/wiki/AddressSanitizer), ce qu'il détecte et comment lire ses rapports
