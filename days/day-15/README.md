# Jour 15 — L'usine des lutins

> **Techno :** Go · **Difficulté :** ⭐⭐ · **Durée :** ~1 h
> **Skill à la clé :** *La concurrence en Go — un pool de goroutines (worker pool) avec des channels, `sync.WaitGroup` et `context` : limiter le parallélisme, garder l'ordre, arrêter proprement à la première erreur, sans data race.*

## Pourquoi c'est utile

Redimensionner 10 000 images, appeler une API pour 5 000 clients, lire 300 fichiers : le faire un par un est lent, tout lancer d'un coup fait tomber le serveur (ou ta limite d'API). La bonne réponse est presque toujours la même : un **pool de N ouvriers** qui se partagent le travail.

C'est le motif de concurrence le plus utilisé en Go, et un grand classique des entretiens. Il tient en 40 lignes, mais chaque ligne compte : un channel jamais fermé et tout se bloque, un `WaitGroup` oublié et une goroutine travaille encore après le retour, une variable partagée sans verrou et le détecteur de course (`-race`) te le fait savoir.

## Ce que tu dois faire

Les commandes de jouets arrivent par milliers. Dans `solutions/day-15/<ton-login>/usine.go` (package `usine`), écris :

```go
func Fabrique[C, J any](ctx context.Context, commandes []C, ouvriers int,
    fabriquer func(context.Context, C) (J, error)) ([]J, error)
```

`Fabrique` appelle `fabriquer` sur chaque commande, avec **au plus `ouvriers` fabrications en même temps**, et renvoie les jouets **dans l'ordre des commandes** : `jouets[i]` est le jouet de `commandes[i]`.

```go
jouets, err := usine.Fabrique(ctx, []string{"luge", "vélo"}, 8,
    func(ctx context.Context, c string) (string, error) { return strings.ToUpper(c), nil })
// jouets = ["LUGE", "VÉLO"], err = nil
```

`C` et `J` sont des types génériques : la même usine fabrique des `string` à partir de `int`, ou des `Jouet` à partir de `Lettre`.

## Les règles exactes

**Le travail**

- Chaque commande est fabriquée **une seule fois**.
- Il n'y a **jamais plus de `ouvriers` appels à `fabriquer` en même temps**, et les ouvriers travaillent vraiment en parallèle : 40 commandes de 50 ms avec 8 ouvriers prennent environ 250 ms, pas 2 s.
- Aucune commande, ou une liste `nil` : une liste vide, sans erreur, et `fabriquer` n'est jamais appelée.
- `ouvriers` inférieur à 1 : une erreur, et `fabriquer` n'est jamais appelée.

**Les erreurs**

- Si `fabriquer` renvoie une erreur, l'usine s'arrête : **plus aucune commande n'est lancée**, et Fabrique renvoie `nil` et **cette erreur**, sans l'envelopper ou en l'enveloppant avec `%w` (le test utilise `errors.Is`).
- Le `ctx` passé aux fabrications **en cours** est annulé dès cette première erreur, pour qu'elles puissent s'arrêter.
- Fabrique renvoie la **première** erreur arrivée, pas les `context.Canceled` des fabrications annulées ensuite.

**Le contexte**

- Si le `ctx` reçu est annulé ou expire, l'usine arrête de lancer des commandes et Fabrique renvoie `ctx.Err()` (`context.Canceled` ou `context.DeadlineExceeded`). Même si `fabriquer` n'écoute pas le contexte, l'usine doit s'arrêter vite : c'est Fabrique qui cesse de distribuer.

**La fin**

- Fabrique ne rend la main que quand **toutes les fabrications lancées sont terminées**, même en cas d'erreur, et sans laisser de goroutine qui tourne.
- Pas de **data race** : le test passe sous `go test -race`.

## Pour commencer

Le dossier [`starter/`](starter) contient `usine.go`, à compléter, un `go.mod` et `usine_test.go`, un premier test à toi, que tu peux enrichir.

```bash
mkdir -p solutions/day-15/<ton-login>
```

```bash
cp days/day-15/starter/* solutions/day-15/<ton-login>/
```

```bash
cd solutions/day-15/<ton-login> && go test -race ./...
```

Il te faut **Go 1.24 ou plus**. `-race` demande cgo : sur Mac et Windows, il marche directement ; sur Linux, il faut `gcc`.

## Comment c'est testé

Les tests du jour sont des tests Go, compilés avec ton `usine.go` (tes propres fichiers `_test.go` restent chez toi). Chacun tourne dans son propre processus, avec 20 s au plus : un blocage ne fait échouer que son test. Les fonctions `fabriquer` des tests comptent combien de fabrications tournent en même temps.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `package usine` et la signature générique de `Fabrique`. |
| Aucune commande | Liste vide et `nil` : rien de fabriqué, pas d'erreur. |
| Ordre | 200 commandes qui ne finissent pas dans l'ordre, puis 1 ouvrier, et plus d'ouvriers que de commandes. |
| Une seule fois | 300 commandes, chacune fabriquée exactement une fois. |
| En même temps | 40 commandes de 50 ms avec 8 ouvriers : moins de 0,9 s, et 8 fabrications simultanées. |
| Limite | 1, 3 et 16 ouvriers : jamais plus de fabrications simultanées. |
| Ouvriers invalides | 0 et -3 : une erreur, rien de fabriqué. |
| Erreur | La commande 20 sur 1000 échoue : son erreur est renvoyée, et la suite n'est pas lancée. |
| Annulation en cours | Une erreur pendant que d'autres fabrications attendent 3 s : elles sont annulées, et Fabrique renvoie la première erreur. |
| Contexte | Annulé après 50 ms, expiré après 80 ms, déjà annulé : arrêt rapide et la bonne erreur. |
| Attente | Plus aucune fabrication en cours au retour de Fabrique, même après une erreur, et plus de goroutine en trop. |
| Data race | Succès, huit erreurs simultanées et annulation, compilés avec `-race`. |

Quand un test bloque, la sortie montre où en sont les goroutines dans ton `usine.go`. Quand `-race` trouve une course, elle montre les deux accès en conflit.

## Tester

```bash
./scripts/check.sh 15 <ton-login>
```

En mode `--native`, il te faut Go, et cgo pour `-race`.

## Indices (sans spoiler)

- **La forme classique :** un channel de travail, N goroutines qui font `for x := range travail { … }`, et une boucle qui envoie le travail puis **ferme le channel**. Sans `close`, les ouvriers attendent pour toujours.
- **Garder l'ordre :** envoie l'**indice** de la commande plutôt que la commande, et range le jouet à cet indice dans un slice créé d'avance. Deux goroutines qui écrivent à des indices différents ne se gênent pas.
- **Attendre :** `sync.WaitGroup`, avec `Add` **avant** de lancer la goroutine et `Done` dans un `defer`.
- **S'arrêter :** `ctx, annule := context.WithCancel(ctx)`. La première erreur appelle `annule()`, et la boucle de distribution fait un `select` entre l'envoi et `<-ctx.Done()`.
- **La première erreur, une seule fois :** plusieurs ouvriers peuvent échouer en même temps. `sync.Once` (ou un `sync.Mutex`) garantit qu'une seule erreur est retenue, sans course.
- **Après l'annulation**, un ouvrier peut encore recevoir une commande : vérifie `ctx.Err()` avant de la lancer.
- **Le générique :** `C` et `J` s'utilisent comme n'importe quel type. `var zero J` donne la valeur nulle d'un `J`, et `make([]J, n)` un slice de n jouets.
- Le paquet [`errgroup`](https://pkg.go.dev/golang.org/x/sync/errgroup) fait une partie de ce travail, mais il n'est pas dans la bibliothèque standard : ici, c'est à toi de l'écrire.

## Pour aller plus loin (non testé)

- Si `fabriquer` panique, toute l'usine s'arrête. Rattrape la panique avec `recover` et transforme-la en erreur.
- Ajoute une barre de progression : un channel qui reçoit chaque commande terminée.
- Compare avec `errgroup.Group` et sa méthode `SetLimit`, qui fait la même chose en quelques lignes.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Go by Example — Worker Pools](https://gobyexample.com/worker-pools), en anglais, avec `WaitGroup` et `Context` dans les pages voisines
- [Go Concurrency Patterns: Pipelines and cancellation](https://go.dev/blog/pipelines), l'article de référence du blog Go
- [Le détecteur de course](https://go.dev/doc/articles/race_detector), ce qu'il trouve et comment lire son rapport
