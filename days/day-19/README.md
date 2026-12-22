# Jour 19 — Le planning des livraisons

> **Techno :** C# · **Difficulté :** ⭐⭐ · **Durée :** ~1 h
> **Skill à la clé :** *LINQ et les intervalles de temps — interroger des données en quelques lignes lisibles, et résoudre les questions que se pose tout agenda : conflits, créneaux libres, ressources nécessaires.*

## Pourquoi c'est utile

C# est le langage des applications d'entreprise, des jeux Unity et d'une bonne partie du cloud. Son arme secrète s'appelle **LINQ** : filtrer, grouper, trier et projeter des données avec une syntaxe proche du SQL, directement dans le code.

Et les intervalles de temps sont partout : réserver une salle, un médecin, un serveur, un vélo. « Est-ce que ces deux rendez-vous se chevauchent ? » paraît simple, jusqu'au jour où l'un finit à la minute où l'autre commence.

## Ce que tu dois faire

Dans `solutions/day-19/<ton-login>/Planning.cs`, complète les cinq méthodes de la classe `Planning`. Les types sont fournis dans `Livraison.cs`, à ne pas modifier :

```csharp
public record Livraison(string Ville, string Traineau, DateTime Debut, DateTime Fin, int Cadeaux);
public record Bilan(string Traineau, int Livraisons, int Cadeaux);
```

Avec le planning d'exemple de `Essai.cs`, tu dois obtenir :

```console
$ dotnet run
Comète : 2 livraison(s), 200 cadeaux
Tornade : 1 livraison(s), 150 cadeaux
Conflit : Paris et Lyon
Comète est libre à 23:15
Traîneaux nécessaires : 2
```

## Les règles exactes

**`Lire(texte)`** lit une livraison par ligne, dans l'ordre :

```text
# La nuit du 24
Paris;Comète;2026-12-24 22:00;2026-12-24 22:45;120
```

- Les lignes vides et celles qui commencent par `#` sont ignorées. Les espaces autour de chaque valeur aussi.
- Une ligne est invalide si elle n'a pas exactement 5 colonnes, si la ville ou le traîneau est vide, si une date n'est pas au format `yyyy-MM-dd HH:mm`, si la fin n'est pas **après** le début, ou si les cadeaux ne sont pas un entier positif ou nul.
- Une ligne invalide lève une `FormatException` dont le message contient `ligne N`. On compte **toutes** les lignes du texte à partir de 1, y compris les vides et les commentaires.

**`Bilans(livraisons)`** donne un bilan par traîneau, du plus de cadeaux au moins. À égalité, par nom.

**`Conflits(livraisons)`** donne les paires de livraisons du **même traîneau** qui se chevauchent.

- Une livraison qui commence à la minute où l'autre finit n'est **pas** en conflit.
- Dans chaque paire, la première est celle qui commence en premier (à égalité, par ville).
- Les paires sont triées de la même façon : selon leur première livraison, puis selon la seconde.

**`PremierCreneau(livraisons, traineau, duree, ouverture, fermeture)`** donne le premier moment, à partir de `ouverture`, où ce traîneau est libre pendant toute la durée. Le créneau peut finir pile à `fermeture`. S'il n'y en a pas : `null`.

**`TraineauxNecessaires(livraisons)`** donne le nombre minimum de traîneaux pour tout livrer, si n'importe quel traîneau peut faire n'importe quelle livraison (on ignore donc la colonne traîneau). Un traîneau qui rentre à 23:00 peut repartir à 23:00.

Les livraisons arrivent dans **n'importe quel ordre**.

## Pour commencer

```bash
mkdir -p solutions/day-19/<ton-login>
```

```bash
cp -R days/day-19/starter/. solutions/day-19/<ton-login>/
```

```bash
cd solutions/day-19/<ton-login> && dotnet run
```

Il te faut le **SDK .NET 8 ou plus** ([téléchargement](https://dotnet.microsoft.com/fr-fr/download)). Si ce n'est pas le 10, change `TargetFramework` dans `atelier.csproj`. Sinon, passe par Docker.

## Comment c'est testé

Seul ton fichier `Planning.cs` est utilisé, sans aucun paquet NuGet.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `Planning.cs` compile, avec les signatures attendues. |
| `Lire` | Commentaires, espaces, passage de minuit, texte vide. |
| `Lire`, erreurs | Dix lignes invalides, et le bon numéro de ligne. |
| `Bilans` | Les totaux, l'ordre et les égalités. |
| `Conflits` | Livraisons imbriquées, bout à bout, mélangées. |
| `PremierCreneau` | Un trou trop court d'une minute, une fermeture dépassée d'une minute. |
| `TraineauxNecessaires` | Enchaînements et livraisons simultanées. |
| Aléatoire | 150 plannings comparés à une version naïve, minute par minute. En cas d'échec, la sortie donne la graine pour rejouer avec `SEED=… --native`. |

## Tester

```bash
./scripts/check.sh 19 <ton-login>
```

## Indices (sans spoiler)

- **Numéroter les lignes :** `Select` existe aussi avec deux paramètres, `(ligne, index) => …`. Fais-le **avant** de filtrer.
- **Lire une date :** `DateTime.TryParseExact` avec `CultureInfo.InvariantCulture`. Un simple `Parse` dépend de la langue de la machine.
- **Le chevauchement :** deux intervalles se chevauchent si chacun commence avant la fin de l'autre. Une seule ligne suffit.
- **Le premier créneau :** trie, puis avance une heure « libre à partir de ». Attention à une courte livraison cachée dans une longue : elle ne doit pas te faire reculer.
- **Le nombre de traîneaux :** pense à une porte d'atelier. +1 à chaque départ, −1 à chaque retour : quel est le maximum dehors ? Et à la même minute, qui passe en premier ?

## Pour aller plus loin (non testé)

- Affecte réellement chaque livraison à un traîneau, avec le nombre minimum trouvé. Une `PriorityQueue` aide bien.
- Que se passe-t-il la nuit du changement d'heure ? Regarde `DateTimeOffset`.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Découvrir LINQ](https://learn.microsoft.com/fr-fr/dotnet/csharp/linq/), en français
- [Les records](https://learn.microsoft.com/fr-fr/dotnet/csharp/language-reference/builtin-types/record), en français
