# Jour 06 — Le message codé des lutins

> **Techno :** Rust · **Difficulté :** ⭐⭐ · **Durée :** ~45 min
> **Skill à la clé :** *Rust — manipuler du texte proprement : `&str` et `String`, parcourir les `char` d'une chaîne UTF-8, arithmétique sans débordement, renvoyer une erreur avec `Result`, écrire des tests avec `cargo test`.*

## Pourquoi c'est utile

Rust est le langage qu'on choisit quand on veut la vitesse du C sans ses plantages : on le trouve dans Firefox, le noyau Linux, Discord, Cloudflare, et dans les outils que tu utilises peut-être déjà (`ripgrep`, `uv`, `ruff`). Son compilateur est exigeant, mais il attrape à la compilation des bugs que les autres langages laissent passer jusqu'en production.

Le texte est le meilleur terrain pour le découvrir. En Rust, une chaîne est de l'UTF-8 : `é` fait 2 octets, `🎄` en fait 4, et le langage t'oblige à choisir entre octets et caractères. Un `u8` qui passe sous zéro fait planter le programme au lieu de donner n'importe quoi. Et une erreur se renvoie dans un `Result`, que l'appelant ne peut pas ignorer. Ici, tu rencontres les trois en écrivant un vrai algorithme de chiffrement.

## Ce que tu dois faire

Le Père Noël a envoyé un message codé aux lutins. Pour le lire, écris une bibliothèque Rust : dans `solutions/day-06/<ton-login>/src/lib.rs`, deux fonctions :

```rust
pub fn chiffrer(texte: &str, cle: &str) -> Result<String, String>
pub fn dechiffrer(texte: &str, cle: &str) -> Result<String, String>
```

Elles appliquent le **chiffre de Vigenère**, une méthode inventée au XVIᵉ siècle : chaque lettre est décalée dans l'alphabet, d'une valeur qui change à chaque lettre selon la clé.

## Les règles exactes

**La clé**

- Elle ne contient **que des lettres de A à Z**, majuscules ou minuscules, et au moins une.
- Chaque lettre vaut un décalage : `A` = 0, `B` = 1, `C` = 2 … `Z` = 25. **La casse ne compte pas** : `noel`, `NOEL` et `NoEl` sont la même clé.
- Une clé vide, ou qui contient autre chose (accent, chiffre, espace, tiret…), est refusée : la fonction renvoie `Err` avec un message qui explique le problème. `NOËL` est refusée, à cause du `Ë`.

**Chiffrer**

- On parcourt le texte caractère par caractère, avec un curseur sur la première lettre de la clé.
- Une **lettre de A à Z** (majuscule ou minuscule) **avance** dans l'alphabet du décalage de la lettre de clé sous le curseur. **L'alphabet boucle** : après `Z` vient `A`. **La casse est conservée** : une minuscule reste une minuscule. Puis le curseur passe à la lettre suivante de la clé. Après la dernière, il revient à la première.
- **Tout autre caractère** (espace, ponctuation, chiffre, retour à la ligne, emoji, et les lettres accentuées comme `é`, `ë`, `ç`) est **recopié tel quel**, et **le curseur ne bouge pas**.

**Déchiffrer**

- Exactement pareil, mais les lettres **reculent** au lieu d'avancer. Avant `A` vient `Z`.
- Pour tout texte et toute clé valide, `dechiffrer(&chiffrer(texte, cle)?, cle)` redonne `texte`.

Exemple : `chiffrer("Joyeux Noël !", "SAPIN")` renvoie `Ok("Bonmhp Ndët !")`.

```
texte     :  J  o  y  e  u  x     N  o  ë  l     !
clé       :  S  A  P  I  N  S     A  P     I
décalage  : 18  0 15  8 13 18     0 15     8
résultat  :  B  o  n  m  h  p     N  d  ë  t     !
```

Les espaces, le `ë` et le `!` ne consomment pas de lettre de la clé. `J` (9) + 18 = 27, qui boucle sur 1 : `B`.

## Le message du Père Noël

Le dossier [`starter/`](starter) contient un projet Cargo prêt à l'emploi :

- `src/lib.rs` : le squelette de tes deux fonctions, avec un test d'exemple ;
- `src/main.rs` : une petite ligne de commande, déjà écrite, qui lit l'entrée standard et appelle **tes** fonctions ;
- `message.txt` : le message codé.

Il te faut [Rust](https://www.rust-lang.org/fr/tools/install) (installé avec `rustup`, qui fournit `cargo`).

```bash
mkdir -p solutions/day-06/<ton-login>
```

```bash
cp -R days/day-06/starter/. solutions/day-06/<ton-login>/
```

```bash
cd solutions/day-06/<ton-login> && cargo run -q -- dechiffrer CLE < message.txt
```

Tant que tes fonctions ne font rien, le message reste illisible. La clé ? C'est ce qui clignote autour du sapin, en un seul mot de 9 lettres. Quand tout est juste, le message apparaît en clair, accents et emojis compris.

Tu peux aussi chiffrer tes propres messages : `echo "Rendez-vous au sapin" | cargo run -q -- chiffrer LUTIN`.

`cargo test` lance les tests écrits dans `src/lib.rs` : un exemple est fourni, ajoute les tiens. Le dossier `target/` (les fichiers compilés) est ignoré grâce au `.gitignore` du starter : ta PR ne contient que `Cargo.toml`, `src/` et éventuellement `Cargo.lock`. Seule la bibliothèque standard est autorisée, sans aucune dépendance dans `Cargo.toml`.

## Comment c'est testé

Les tests compilent ton `src/lib.rs` (pas `main.rs`) et appellent directement tes deux fonctions.

| Test | Ce qui est vérifié |
|---|---|
| Compilation | `src/lib.rs` compile, et `chiffrer` et `dechiffrer` ont exactement la signature demandée. Ton `Cargo.toml` ne sert qu'à lire l'édition de Rust. |
| Décalage | Des mots en majuscules, avec une clé plus courte que le message. |
| Alphabet qui boucle | `X`, `Y`, `Z` repartent à `A` ; aussi en minuscules. |
| Casse | Les majuscules et les minuscules du texte sont conservées. |
| Clé en minuscules | `NOEL`, `noel`, `NoEl` et `nOeL` donnent le même résultat. |
| Lettres seulement | Espaces, ponctuation, chiffres et retours à la ligne ne font pas avancer la clé. |
| Accents et emojis | `é`, `ë`, `ç`, `🎄`, `❄️`… sont recopiés tels quels, sans consommer la clé. |
| Déchiffrer | Des lettres qui reculent avant `A`, et des messages complets qui reviennent à l'original. |
| Clé invalide | Clé vide, avec accent, chiffre, tiret ou espace : `Err` avec un message, pour les deux fonctions, sans planter. |
| Long message | 500 Ko chiffrés en moins de 3 s. |
| Messages aléatoires | 100 messages générés au hasard à chaque lancement, chiffrés puis déchiffrés, comparés caractère par caractère avec les règles. |

Les tests compilent en mode debug : un calcul qui déborde (un `u8` qui passe sous zéro, par exemple) fait **planter** le test, et la sortie indique la ligne de `src/lib.rs` en cause. Quand un résultat est faux, la sortie montre l'appel, le résultat obtenu et celui attendu. Pour les messages aléatoires, elle donne aussi la **graine** pour rejouer exactement les mêmes :

```bash
SEED=123456 ./scripts/check.sh 6 <ton-login> --native
```

En mode Docker, la variable n'est pas transmise au conteneur : d'où le `--native`, qui demande Rust installé sur ta machine.

## Tester

```bash
./scripts/check.sh 6 <ton-login>
```

## Indices (sans spoiler)

- **Caractères ou octets :** `texte.chars()` parcourt les caractères, `texte.bytes()` les octets. Avec `é` ou `🎄` dans le texte, ce n'est pas du tout la même chose. Et `texte[i]` ne compile pas : Rust refuse d'indexer une chaîne UTF-8.
- **Qu'est-ce qu'une lettre ?** Lis bien la [doc de `char`](https://doc.rust-lang.org/std/primitive.char.html) : `is_alphabetic` et `is_ascii_alphabetic` ne répondent pas pareil pour `é`. Laquelle correspond aux règles ?
- **Faire des calculs sur une lettre :** `c as u8 - b'A'` donne la position d'une majuscule (`b'A'` est l'octet de `A`). Dans l'autre sens, `char::from(octet)`. Mais un `u8` qui passe sous 0 fait planter le programme : pour reculer, travaille avec un type signé, comme `i32`.
- **Le modulo :** en Rust, `-3 % 26` vaut `-3`, pas `23`. Regarde [`rem_euclid`](https://doc.rust-lang.org/std/primitive.i32.html#method.rem_euclid).
- **La clé :** que renvoie `"".chars().all(...)` ? Une clé vide passe ce genre de vérification sans erreur. Et `i % 0`, ça donne quoi ?
- **Le long message :** `texte.chars().nth(i)` reparcourt le texte depuis le début à chaque appel. Dans une boucle, ça fait vite des milliards d'opérations. Parcours le texte une seule fois.
- **Ne pas tout écrire deux fois :** `chiffrer` et `dechiffrer` ne diffèrent que d'un signe.

## Pour aller plus loin (non testé)

- Un vrai type d'erreur : un `enum CleInvalide { Vide, Caractere(char) }` à la place de `String`, avec `impl std::fmt::Display`.
- **Casser** un Vigenère sans la clé : la méthode de Kasiski retrouve la longueur de la clé, puis l'analyse de fréquences (le `E` est la lettre la plus courante en français) retrouve chaque lettre. Essaie-la sur un long texte que tu as chiffré toi-même.
- Une option `--fichier` dans `main.rs` pour lire un fichier au lieu de l'entrée standard.
- Compare la vitesse en mode debug et en mode release : `cargo build --release`, puis chiffre un fichier de 100 Mo avec les deux binaires.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Le langage de programmation Rust](https://jimskapt.github.io/rust-book-fr/), le livre officiel traduit en français : chapitres 8.2 (les chaînes UTF-8), 9.2 (`Result`) et 11 (les tests)
- [Rust — `char`](https://doc.rust-lang.org/std/primitive.char.html), toutes les méthodes sur un caractère
- [Rust — `Iterator`](https://doc.rust-lang.org/std/iter/trait.Iterator.html), dont `cycle`, `zip` et `enumerate`
- [Chiffre de Vigenère](https://fr.wikipedia.org/wiki/Chiffre_de_Vigen%C3%A8re), l'histoire et la méthode de Kasiski, sur Wikipédia
