# Jour 23 — La mémoire du Père Noël

> **Techno :** Rust · **Difficulté :** ⭐⭐⭐ · **Durée :** ~2 h
> **Skill à la clé :** *Les structures de données et la possession en Rust — construire un cache LRU générique où chaque opération est en O(1), sans une ligne d'`unsafe`.*

## Pourquoi c'est utile

Le Père Noël connaît des milliards de lettres, mais sa mémoire a des limites. Quand elle est pleine, il oublie **celle qu'il n'a pas relue depuis le plus longtemps**. C'est un cache **LRU** (*Least Recently Used*), et il y en a dans ton navigateur, ta base de données, ton processeur et Redis.

C'est aussi une question classique d'entretien technique. Et en Rust, elle prend une autre saveur : la solution habituelle est une liste **doublement** chaînée, où chaque élément est désigné par deux autres. Or en Rust, une valeur n'a qu'un seul propriétaire. Il va falloir ruser.

C'est le dernier jour à trois étoiles. Prends ton temps.

## Ce que tu dois faire

Dans `solutions/day-23/<ton-login>/src/lib.rs`, écris `Cache<K, V>` :

| Méthode | Ce qu'elle fait |
|---|---|
| `new(capacite)` | Un cache vide, qui garde au plus `capacite` entrées. |
| `taille()` | Le nombre d'entrées. |
| `lire(&cle)` | La valeur, ou `None`. La clé devient **la plus récente**. |
| `regarder(&cle)` | La valeur, ou `None`, **sans** changer l'ordre. |
| `inserer(cle, valeur)` | Ajoute ou remplace. La clé devient la plus récente. Rend ce qui quitte le cache. |
| `retirer(&cle)` | Enlève l'entrée et rend sa valeur, ou `None`. |
| `cles()` | Les clés, de la plus récente à la plus ancienne. |

Avec l'exemple de `main.rs` :

```console
$ cargo run
Zoé veut Some("un train")
Sort du cache : Some(("Malo", "une toupie"))
Dans le cache : ["Inès", "Zoé"]
```

## Les règles exactes

- `inserer` rend `Option<(K, V)>` :
  - la clé était déjà là : la paire avec l'**ancienne valeur**, et rien d'autre ne sort ;
  - le cache était plein : l'entrée la plus ancienne ;
  - sinon : `None`.
- Avec une capacité de `0`, `inserer` rend tout de suite la paire reçue.
- `lire`, `regarder`, `inserer` et `retirer` sont en **O(1)** : leur temps ne dépend pas du nombre d'entrées. `cles` peut tout parcourir.
- **Pas d'`unsafe`**, et aucune dépendance : la bibliothèque standard suffit.
- `K` est `Hash + Eq + Clone`. `V` peut être **n'importe quel type**, même s'il ne se clone pas.
- On peut lire un `Cache<String, _>` avec un `&str`. Les signatures du fichier de départ le permettent déjà.
- Une valeur qui sort du cache n'y reste pas en mémoire, et le cache ne grossit pas au fil du temps.

## Pour commencer

```bash
mkdir -p solutions/day-23/<ton-login>
```

```bash
cp -R days/day-23/starter/. solutions/day-23/<ton-login>/
```

```bash
cd solutions/day-23/<ton-login> && cargo run
```

Il te faut Rust avec Cargo : [rustup.rs](https://rustup.rs/). Sinon, passe par Docker.

## Comment c'est testé

Seul ton dossier `src/` est utilisé, compilé en mode `release`. Chaque test a son propre processus et 15 secondes.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | Le code compile, sans `unsafe`, avec les signatures attendues. |
| Les bases | Insérer, lire, compter. |
| Cache plein | Le plus ancien sort, et il est rendu. |
| `lire` | L'ordre change, donc l'entrée qui sort aussi. |
| `regarder` | L'ordre ne change pas. |
| Remplacer | L'ancienne valeur est rendue, la taille ne bouge pas. |
| `retirer` | Au début, au milieu et à la fin, puis on réinsère. |
| Petites capacités | `1` et `0`. |
| Types | Des clés `String` lues avec un `&str`, des valeurs non clonables, et leur libération. |
| Aléatoire | 400 scénarios comparés à une version naïve. En cas d'échec, la sortie donne les dernières opérations et la graine pour rejouer avec `SEED=… --native`. |
| Vitesse | 200 000 entrées, plus d'un million d'opérations. |
| Mémoire | Deux millions d'opérations sur un cache de 100 entrées. |

## Tester

```bash
./scripts/check.sh 23 <ton-login>
```

## Indices (sans spoiler)

- **Commence simple :** un `VecDeque` de paires, que tu parcours à chaque fois. Tu passeras onze tests sur douze, et tu auras compris les règles. Puis change la structure.
- **Deux structures ensemble :** une `HashMap` pour trouver, une liste chaînée pour l'ordre. Aucune des deux ne suffit seule.
- **Des indices, pas des pointeurs :** range toutes les entrées dans un `Vec`. Une entrée désigne ses voisines par leur **position**. Un `usize` se copie, et le vérificateur d'emprunts te laisse tranquille.
- **Peu de fonctions, bien choisies :** « détacher l'entrée i » et « mettre l'entrée i en tête » suffisent à presque tout écrire.
- **Les trous dans le `Vec` :** `swap_remove` retire un élément en O(1), en mettant le dernier à sa place. Le dernier a donc changé d'adresse : qui faut-il prévenir ?
- **`regarder` prend `&self` :** tu ne peux rien y modifier. C'est la signature qui fait respecter la règle.

## Pour aller plus loin (non testé)

- Ajoute `lire_ou(cle, || valeur)`, qui calcule la valeur seulement si elle manque.
- Écris un itérateur `iter()` au lieu de `cles()`, sans allouer de mémoire.
- Lis [Learn Rust With Entirely Too Many Linked Lists](https://rust-unofficial.github.io/too-many-lists/), un livre gratuit et drôle sur ce sujet précis.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [`Vec::swap_remove`](https://doc.rust-lang.org/std/vec/struct.Vec.html#method.swap_remove), en anglais
- [Le Rust Book : la possession](https://jimskapt.github.io/rust-book-fr/ch04-00-understanding-ownership.html), en français
