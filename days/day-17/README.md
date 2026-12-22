# Jour 17 — Le carnet des rennes

> **Techno :** Ruby · **Difficulté :** ⭐ · **Durée :** ~40 min
> **Skill à la clé :** *Les blocs et les collections en Ruby — écrire sa propre collection avec `each` et `Enumerable`, puis filtrer, grouper, trier et résumer des données sans une seule boucle `for`.*

## Pourquoi c'est utile

Ruby fait tourner GitHub, Shopify et une bonne partie des startups qui utilisent Rails. Ce qui le rend agréable, ce sont ses **blocs** : on décrit ce qu'on veut (`sort_by { … }`, `group_by { … }`), pas comment parcourir le tableau.

Le plus beau tour du langage tient en deux lignes : écris `each`, ajoute `include Enumerable`, et ta classe gagne d'un coup une cinquantaine de méthodes. Et trier, grouper et résumer des données, tu le feras dans tous les langages.

## Ce que tu dois faire

Dans `solutions/day-17/<ton-login>/carnet.rb`, écris la classe `Carnet`. Elle reçoit un tableau de rennes, chacun étant un `Hash` :

```ruby
{ nom: 'Comète', equipe: 'avant', vitesse: 72 }
```

| Méthode | Ce qu'elle renvoie |
|---|---|
| `each { \|renne\| … }` | Donne chaque renne au bloc, dans l'ordre reçu. **Sans bloc**, renvoie un `Enumerator`. |
| `plus_rapides(n)` | Les **noms** des `n` rennes les plus rapides. À vitesse égale, par ordre alphabétique. |
| `par_equipe` | Un `Hash` `équipe => noms`, avec les équipes **et** les noms triés. |
| `vitesse_moyenne` | Un `Hash` `équipe => moyenne`, arrondie à **une décimale**. |
| `filtrer { \|renne\| … }` | Un **nouveau `Carnet`** avec les rennes pour lesquels le bloc est vrai. |
| `resume` | Une phrase : `7 rennes, 3 équipes, le plus rapide : Rodolphe`. |

## Les règles exactes

- `Carnet` inclut le module **`Enumerable`** : `carnet.map`, `carnet.count` ou `carnet.min_by` marchent directement.
- `filtrer` ne modifie **pas** le carnet de départ, et ses résultats s'enchaînent : `carnet.filtrer { … }.filtrer { … }.resume`.
- `plus_rapides(100)` sur 7 rennes renvoie les 7 noms, `plus_rapides(0)` un tableau vide.
- `resume` accorde les mots : `1 renne, 1 équipe, le plus rapide : Tornade`. À vitesse égale, le premier par ordre alphabétique.
- Sur un carnet **vide** : `[]`, `{}`, `{}`, et `resume` renvoie `Aucun renne`.
- L'ordre alphabétique est celui de `sort` en Ruby. Les accents passent donc après le `z` : c'est voulu.

## Pour commencer

```bash
mkdir -p solutions/day-17/<ton-login>
```

```bash
cp days/day-17/starter/* solutions/day-17/<ton-login>/
```

```bash
cd solutions/day-17/<ton-login> && ruby essai.rb
```

Il te faut **Ruby 3.0 ou plus**. Le Ruby fourni avec macOS est trop ancien : `brew install ruby`, ou passe par Docker.

## Comment c'est testé

| Test | Ce qui est vérifié |
|---|---|
| Chargement | `carnet.rb` se charge et définit `Carnet`. |
| `each` | Avec un bloc, puis sans bloc. |
| `Enumerable` | Le module est inclus, et `map`, `count`, `min_by` marchent. |
| `plus_rapides` | L'ordre, les égalités, `0`, et plus que le nombre de rennes. |
| `par_equipe` | Les équipes et les noms triés. |
| `vitesse_moyenne` | L'arrondi, et des moyennes qui ne tombent pas juste. |
| `filtrer` | Un vrai `Carnet`, enchaînable, et le premier intact. |
| `resume` | La phrase, au singulier et au pluriel. |
| Carnet vide | Chaque méthode sans aucun renne. |
| Aléatoire | 40 troupeaux de 2 à 40 rennes. En cas d'échec, la sortie donne la graine pour rejouer avec `SEED=… --native`. |

## Tester

```bash
./scripts/check.sh 17 <ton-login>
```

## Indices (sans spoiler)

- **Passer un bloc plus loin :** `def each(&bloc)` récupère le bloc, et `@rennes.each(&bloc)` le transmet. `block_given?` dit s'il y en a un, et `enum_for(:each)` crée l'`Enumerator`.
- **Trier sur deux critères :** `sort_by` accepte un tableau, comparé case par case. Pour un tri décroissant sur un nombre, pense au signe moins.
- **Grouper :** `group_by` renvoie un `Hash`, et `transform_values` en change les valeurs.
- **La moyenne :** en Ruby, `121 / 2` vaut `60`. Il faut au moins un `Float`.
- **`select` ou `select!` :** avec le point d'exclamation, le tableau d'origine est modifié.

## Pour aller plus loin (non testé)

- Rends le carnet **paresseux** : `carnet.lazy.select { … }.first(3)` s'arrête dès qu'il a trois rennes. Pourquoi ça marche déjà ?
- Remplace les `Hash` par un `Data.define(:nom, :equipe, :vitesse)`, immuable (Ruby 3.2).

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [`Enumerable`](https://docs.ruby-lang.org/en/3.4/Enumerable.html), la liste de tout ce que tu gagnes
- [Ruby en vingt minutes](https://www.ruby-lang.org/fr/documentation/quickstart/), en français
