# Jour 21 — Le plan de fabrication

> **Techno :** Swift · **Difficulté :** ⭐⭐⭐ · **Durée :** ~2 h
> **Skill à la clé :** *Les graphes de dépendances — le tri topologique, la détection de cycles et le chemin critique, au cœur de tous les outils de build, gestionnaires de paquets et plannings de projet.*

## Pourquoi c'est utile

On ne peut pas peindre un jouet avant de l'avoir assemblé, ni l'assembler avant d'avoir scié le bois. `npm install`, un tableur qui recalcule ses cellules, une CI qui enchaîne ses jobs : tous répondent à la même question. **Dans quel ordre faire les choses, quand certaines en attendent d'autres ?**

Swift, le langage des apps iPhone et Mac, s'y prête bien : ses `enum` transportent des données, et ses erreurs disent précisément ce qui cloche.

C'est l'un des trois jours les plus durs du calendrier. Avance méthode par méthode, les tests sont indépendants.

## Ce que tu dois faire

Dans `solutions/day-21/<ton-login>/Plan.swift`, complète la structure `Plan`. Les types `Etape` et `ErreurPlan` sont fournis dans `Etape.swift`, à ne pas modifier.

Avec l'exemple de `main.swift`, tu dois obtenir :

```console
$ swiftc *.swift -o essai && ./essai
Ordre : dessiner, scier, assembler, peindre, emballer
Durée : 100 min
Chemin critique : scier → assembler → peindre → emballer
dessiner peut attendre 30 min
Plan impossible : cycle(["poule", "œuf"])
```

(Pour la dernière ligne, `["œuf", "poule"]` est tout aussi juste.)

## Les règles exactes

**`init(_ etapes:)`** vérifie le plan et lance une `ErreurPlan`, dans cette priorité :

1. `.doublon(nom)` si deux étapes ont le même nom ;
2. `.inconnue(etape:attend:)` si une étape en attend une qui n'existe pas ;
3. `.cycle([…])` si des étapes s'attendent en rond. Chaque étape de la liste attend **la suivante**, et la dernière attend la première. Seules les étapes du cycle y figurent, une seule fois chacune. N'importe quel cycle, à partir de n'importe quelle étape, convient. Une étape qui s'attend elle-même donne `.cycle(["a"])`.

**`ordre()`** donne toutes les étapes, chacune après celles qu'elle attend. Quand plusieurs sont **prêtes** au même moment, c'est le plus petit nom qui passe (`<` sur `String`).

**`duree()`** donne le temps total, avec autant de lutins qu'il faut : tout ce qui peut se faire en même temps se fait en même temps.

**`debuts()`** donne la minute de début au plus tôt de chaque étape.

**`marges()`** donne le nombre de minutes de retard que chaque étape peut prendre, à elle seule, sans changer la durée totale.

**`cheminCritique()`** donne une suite d'étapes où chacune **attend directement la précédente**, et dont les durées ajoutées font exactement `duree()`. S'il y en a plusieurs, n'importe laquelle convient.

Et aussi :

- Une étape peut attendre deux fois la même (`apres: ["a", "a"]`) : ça ne change rien.
- Une durée peut valoir 0, jamais moins.
- Un plan vide est valable : `[]`, `0`, `[:]`.
- Ça doit rester rapide avec **200 000 étapes**.

## Pour commencer

```bash
mkdir -p solutions/day-21/<ton-login>
```

```bash
cp days/day-21/starter/* solutions/day-21/<ton-login>/
```

```bash
cd solutions/day-21/<ton-login> && swiftc *.swift -o essai && ./essai
```

Il te faut **Swift 5.9 ou plus**. Sur Mac, il vient avec les outils de Xcode. Sur Linux et Windows, le plus simple est Docker. Ne commite pas le fichier `essai`.

## Comment c'est testé

Seul ton fichier `Plan.swift` est utilisé, compilé avec `-O`. Chaque test a son propre processus et 15 secondes.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `Plan.swift` compile, avec les signatures attendues. |
| `ordre` | L'exemple, et un plan où trier par nom ne suffit pas. |
| `duree`, `debuts` | Les étapes en parallèle. |
| `cheminCritique`, `marges` | L'exemple, et deux chaînes indépendantes. |
| Cas limites | Un plan vide, une étape attendue deux fois. |
| Doublons, inconnues | La bonne erreur, avec les bons noms. |
| Cycles | Le cycle exact, sans les étapes autour. |
| Aléatoire | 300 petits plans comparés à une version naïve. En cas d'échec, la sortie donne la graine pour rejouer avec `SEED=… --native`. |
| Très long | 200 000 étapes à la suite, puis refermées en boucle. |
| Très large | 200 000 étapes prêtes en même temps. |

## Tester

```bash
./scripts/check.sh 21 <ton-login>
```

## Indices (sans spoiler)

- **L'ordre :** compte ce que chaque étape attend encore. Celles à zéro sont prêtes. Quand tu en finis une, ses suivantes attendent une étape de moins. C'est l'algorithme de **Kahn**.
- **Le plus petit nom, vite :** chercher le minimum dans un tableau à chaque tour est trop lent. Swift n'a pas de file de priorité dans sa bibliothèque standard, mais tu en as peut-être déjà croisé une au Jour 10. Un **tas binaire** tient en trente lignes.
- **Trouver le cycle :** quand plus rien n'est prêt et qu'il reste des étapes, chacune en attend une autre qui reste. Pars de l'une d'elles et suis ce qu'elle attend : tu finiras par repasser au même endroit.
- **Les marges :** parcours l'ordre **à l'envers**, avec la fin au plus tard de chaque étape. La marge est la différence avec la fin au plus tôt.
- **200 000 étapes :** une fonction qui s'appelle elle-même 200 000 fois fait déborder la pile. Une boucle, non.
- **Des `Int` plutôt que des `String` :** donne un numéro à chaque étape au départ, et travaille avec des tableaux.

## Pour aller plus loin (non testé)

- Et avec seulement deux lutins ? Trouver le meilleur planning devient un problème **NP-difficile**. Écris une version « assez bonne ».
- Demain, tu utiliseras un outil vieux de cinquante ans qui fait exactement ce que tu viens de coder.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Tri topologique](https://fr.wikipedia.org/wiki/Tri_topologique), en français
- [La gestion des erreurs en Swift](https://docs.swift.org/swift-book/documentation/the-swift-programming-language/errorhandling/), en anglais
