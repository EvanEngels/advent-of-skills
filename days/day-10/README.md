# Jour 10 — Le GPS du traîneau

> **Techno :** Java · **Difficulté :** ⭐⭐⭐ · **Durée :** ~1 h 30
> **Skill à la clé :** *Algorithmique — représenter un graphe pondéré et y trouver le plus court chemin avec l'algorithme de Dijkstra et une file de priorité, en Java moderne : `record`, `Optional`, `Map`, `PriorityQueue`, exceptions.*

## Pourquoi c'est utile

Ton GPS, Google Maps, le routage des paquets sur Internet, le calcul d'un trajet SNCF ou d'un itinéraire dans un jeu vidéo : derrière, il y a presque toujours un graphe et un plus court chemin. L'algorithme de Dijkstra (1956) est **le** classique des entretiens techniques, et pour cause : il demande de choisir la bonne structure de données. La même idée, codée avec une liste au lieu d'une file de priorité, passe de quelques millisecondes à plusieurs minutes.

Java reste un des langages les plus demandés en entreprise. Ici, tu en utilises la version moderne : des `record` au lieu des classes à getters, `Optional` au lieu de `null`, `var`, `Map.merge`.

## Ce que tu dois faire

Les lutins ont relevé toutes les routes du traîneau dans un fichier. Dans `solutions/day-10/<ton-login>/Gps.java`, écris la classe `Gps` :

```java
public final class Gps {
    public record Trajet(List<String> etapes, long distance) {}

    public static Gps depuis(List<String> lignes)
    public Optional<Trajet> plusCourtChemin(String depart, String arrivee)
}
```

- `depuis` lit la carte, une ligne du fichier par élément de la liste, et renvoie un `Gps` prêt à calculer des trajets.
- `plusCourtChemin` renvoie le trajet le plus court entre deux villages : la liste des villages traversés, **départ et arrivée compris**, et la distance totale.

Le record `Trajet` est imposé tel quel. Il peut aussi être écrit à côté de `Gps`, dans un autre fichier `Trajet.java`. Tu peux ajouter autant de méthodes, de classes et de fichiers `.java` que tu veux, tant qu'ils sont dans ton dossier et sans `package`.

## Les règles exactes

**La carte**

- Une route par ligne : `village village distance`, séparés par **un ou plusieurs espaces ou tabulations**. Les espaces en début et en fin de ligne ne comptent pas.
- Un nom de village ne contient pas d'espace, mais peut contenir des accents ou `_` : `Pôle_Nord`, `Tromsø`, `Écosse`.
- La distance est en **mètres** : un entier **strictement positif**, qui peut dépasser deux milliards (et donc la capacité d'un `int`).
- Les routes sont **à double sens** : `Pôle_Nord Laponie 300000` permet d'aller dans les deux sens.
- Deux villages peuvent être reliés par **plusieurs routes** : le traîneau prend la plus courte.
- Une ligne vide, ou qui commence par `#` (après d'éventuels espaces), est ignorée.

**Une ligne invalide** fait lever une `IllegalArgumentException` à `depuis`, dont le message contient **le numéro de la ligne** : `"ligne 7 : …"`. Les lignes se comptent à partir de 1, commentaires et lignes vides compris. Une ligne est invalide si :

- elle n'a pas exactement 3 champs ;
- la distance n'est pas un entier (`dix`, `2.5`), ou n'est pas strictement positive (`0`, `-5`) ;
- la route relie un village à lui-même (`Atelier Atelier 3`).

**Le trajet**

- `plusCourtChemin` renvoie le chemin de distance **minimale**. S'il y en a plusieurs de même longueur, n'importe lequel convient.
- `Optional.empty()` si le départ ou l'arrivée n'apparaît sur aucune route, ou si aucun chemin ne les relie.
- Si le départ est l'arrivée (et que le village existe), le trajet est `[village]`, de distance `0`.
- `plusCourtChemin` ne lève jamais d'exception.

Exemple, avec la `carte.txt` du starter :

```console
$ java Gps.java carte.txt Pôle_Nord Paris
Pôle_Nord → Laponie → Norvège → Danemark → Paris
2050000 m
$ java Gps.java carte.txt Pôle_Nord Atelier
Pôle_Nord → Entrepôt → Atelier
2000 m
$ java Gps.java carte.txt Paris Phare
Aucun chemin de Paris à Phare.
```

La route directe vers l'atelier fait 10 000 m. Passer par l'entrepôt en fait 2 000 : **le plus court n'est pas toujours celui qui a le moins de routes**.

## Pour commencer

Le dossier [`starter/`](starter) contient `Gps.java`, avec le record, les deux méthodes à écrire et un `main` déjà prêt, et `carte.txt`, une carte pour essayer.

```bash
mkdir -p solutions/day-10/<ton-login>
```

```bash
cp days/day-10/starter/* solutions/day-10/<ton-login>/
```

```bash
cd solutions/day-10/<ton-login> && java Gps.java carte.txt Pôle_Nord Paris
```

Il te faut un **JDK 21 ou plus** (les tests utilisent Java 25). `java Gps.java` compile et lance le fichier en une commande, sans `javac` ni projet Maven. Pas de JDK ? [Adoptium](https://adoptium.net/fr/) en propose un pour chaque système, ou `brew install openjdk` sur Mac.

## Comment c'est testé

Les tests compilent tous les fichiers `.java` de ton dossier, puis appellent `Gps.depuis` et `plusCourtChemin` directement.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | Tes fichiers `.java` compilent. |
| Signatures | `Gps.depuis`, `plusCourtChemin` et le record `Trajet(List<String> etapes, long distance)` existent, avec ces types. |
| Petite carte | Huit trajets sur une carte de 14 routes, dont le raccourci de l'entrepôt. |
| La carte | Commentaires, lignes vides, espaces et tabulations, routes dans les deux sens, route en double. |
| Lignes invalides | Chaque cas de la liste : `IllegalArgumentException`, avec le bon numéro de ligne dans le message. |
| Pas de chemin | Village inconnu, village sur une île, départ = arrivée, carte vide. |
| Grandes distances | Des routes de plusieurs milliards de mètres. |
| Cartes aléatoires | 25 cartes de 5 à 40 villages générées au hasard, 60 trajets chacune. |
| Grande carte | 100 000 villages, 300 000 routes, 10 trajets : le tout en moins de 15 secondes. |

Chaque trajet est vérifié de bout en bout : il part du bon village, arrive au bon village, chaque étape suit une vraie route, la distance annoncée est la somme des routes, et c'est la plus courte possible.

Quand un test échoue, la sortie montre le trajet obtenu, la distance attendue et la carte. Pour les cartes aléatoires, elle donne aussi la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 10 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande un JDK sur ta machine.

## Tester

```bash
./scripts/check.sh 10 <ton-login>
```

## Indices (sans spoiler)

- **Le graphe :** une `Map<String, Map<String, Long>>` donne, pour chaque village, ses voisins et la longueur de la route. `Map.merge` garde facilement la plus courte de deux routes.
- **Découper une ligne :** `split(" ")` ne gère ni deux espaces de suite ni les tabulations. Regarde du côté de `"\\s+"` et de `strip()`.
- **`int` ou `long` :** `Integer.parseInt("3000000000")` lève une exception. Et un `int` qui déborde ne prévient pas : il devient négatif.
- **L'idée de Dijkstra :** on sort toujours de la file le village **le plus proche du départ** parmi ceux qu'on n'a pas encore traités. À ce moment-là, sa distance est définitive. Un village peut être découvert plusieurs fois avec des distances de plus en plus courtes : sa distance n'est sûre que quand il **sort** de la file, pas quand il y **entre**.
- **La file de priorité :** chercher le plus proche en parcourant tous les villages marche sur une petite carte… et prend des minutes sur la grande. `PriorityQueue` le fait en temps logarithmique. Elle ne sait pas modifier la priorité d'un élément déjà dedans : ajoute un nouvel élément, et ignore les anciens quand ils ressortent.
- **Retrouver le chemin :** retiens, pour chaque village, celui par lequel tu y es arrivé. À la fin, remonte depuis l'arrivée.
- **`Optional`** se construit avec `Optional.of(...)` et `Optional.empty()`, jamais avec `null`.

## Pour aller plus loin (non testé)

- Ajoute un mode « moins de routes possible » : c'est un parcours en largeur (BFS), sans file de priorité.
- Une route peut être fermée par la neige : ajoute `plusCourtCheminSans(depart, arrivee, Set<String> villagesFermes)`.
- Lis la page sur **A\*** (A étoile) : avec des coordonnées pour chaque village, on peut guider Dijkstra vers l'arrivée et explorer beaucoup moins de villages.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Algorithme de Dijkstra](https://fr.wikipedia.org/wiki/Algorithme_de_Dijkstra), avec une animation du déroulé
- [`PriorityQueue`](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/PriorityQueue.html), la documentation Java 25
- [Les records en Java](https://dev.java/learn/records/), sur dev.java
