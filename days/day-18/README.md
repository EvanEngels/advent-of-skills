# Jour 18 — Le livre d'or piégé

> **Techno :** PHP · **Difficulté :** ⭐⭐ · **Durée :** ~1 h
> **Skill à la clé :** *Sécurité web — repérer et corriger les failles les plus courantes d'une application : injection SQL, XSS, mots de passe en clair et CSRF.*

## Pourquoi c'est utile

PHP fait tourner WordPress, et avec lui une énorme part du web. Mais les failles d'aujourd'hui n'ont rien de propre à PHP : elles existent dans tous les langages, et reviennent chaque année dans le classement [OWASP](https://owasp.org/www-project-top-ten/). Une seule apostrophe mal gérée suffit à vider une base de données.

Aujourd'hui, tu ne pars pas d'une page blanche. Tu reçois du code **qui marche**, et tu dois le lire avec les yeux d'un pirate avant de le réparer. C'est exactement ce qu'on fait en revue de code.

## Ce que tu dois faire

Lutin Naïf a codé `LivreDor.php`, le livre d'or de l'atelier. Tout fonctionne… et tout est piraté. Répare-le dans `solutions/day-18/<ton-login>/LivreDor.php`, **sans changer le nom ni la signature des méthodes**.

Commence par voir les dégâts :

```console
$ php essai.php
Pirate connecté sans mot de passe : OUI
…
<article><h2>Pirate</h2><p><script>alert("piraté")</script></p></article>
```

## Les règles exactes

**Injection SQL**

- Aucune valeur reçue ne peut modifier une requête, dans **aucune** des méthodes.
- Une apostrophe est un caractère comme un autre : le pseudo `L'Étoile` et le message `J'aime l'hiver` fonctionnent.
- Dans `chercher`, `%`, `_` et `\` sont cherchés **tels quels** : `chercher('%')` ne trouve que les messages qui contiennent un `%`.

**Mots de passe**

- Ils sont hachés avec une fonction **faite pour les mots de passe**, avec un sel : deux lutins avec le même mot de passe n'ont pas la même valeur en base. `md5` et `sha256` ne conviennent pas.

**XSS**

- `afficher` montre **exactement** le texte écrit par le visiteur : `<b>coucou</b>` s'affiche avec ses chevrons, il ne passe pas en gras et ne disparaît pas.
- La base garde le message **tel quel** : l'échappement se fait à l'affichage.
- Le site ne devient un lien que s'il commence par `http://` ou `https://`. Sinon, l'article s'affiche sans lien.
- La structure ne change pas : `<article><h2>pseudo</h2><p>message</p><a href="site">Son site</a></article>`.

**CSRF**

- `jeton` renvoie un jeton **imprévisible** d'au moins 32 caractères, le même pendant toute la session.
- `jetonValide` n'accepte que le jeton de cette session. Un jeton absent, vide, ou une session sans jeton : `false`.

Les tables `lutins` et `messages` gardent leurs colonnes.

## Pour commencer

```bash
mkdir -p solutions/day-18/<ton-login>
```

```bash
cp days/day-18/starter/* solutions/day-18/<ton-login>/
```

```bash
cd solutions/day-18/<ton-login> && php essai.php
```

Il te faut **PHP 8.1 ou plus** avec SQLite et l'extension DOM (inclus sur Mac avec `brew install php` ; sur Linux, ajoute `php-sqlite3` et `php-xml`). Sinon, passe par Docker.

## Comment c'est testé

Les tests **attaquent** ta classe, sur une base SQLite en mémoire. La page est ensuite relue par un analyseur HTML, comme le ferait un navigateur.

| Test | Ce qui est vérifié |
|---|---|
| Chargement | `LivreDor.php` définit la classe et ses sept méthodes. |
| Usage normal | Inscription, connexion, messages, recherche et affichage marchent toujours. |
| SQL : connexion | Cinq tentatives d'entrer sans mot de passe. |
| SQL : messages | Des apostrophes partout, un faux message, et une recherche qui veut lire la table des lutins. |
| Recherche | `%`, `_` et `\` cherchés tels quels. |
| Mots de passe | Un vrai hachage de mot de passe, avec un sel. |
| XSS : texte | Du HTML dans le pseudo et le message : aucune balise ne passe, et le texte lu est identique. |
| XSS : lien | `javascript:`, `data:`, un guillemet dans l'adresse, et un vrai lien avec `&`. |
| CSRF | Un jeton imprévisible, propre à la session, comparé strictement. |

Quand une attaque réussit, la sortie montre laquelle.

## Tester

```bash
./scripts/check.sh 18 <ton-login>
```

## Indices (sans spoiler)

- **SQL :** ne colle jamais une valeur dans une requête. `prepare` avec des `?`, puis `execute([...])` : la base reçoit la requête et les valeurs séparément.
- **`LIKE` :** même avec une requête préparée, `%` garde son sens. Il faut l'échapper toi-même, et dire à SQLite quel est le caractère d'échappement avec `ESCAPE`.
- **Mots de passe :** PHP a deux fonctions pour ça, l'une pour hacher, l'autre pour vérifier. Tu ne peux plus comparer dans le `WHERE`.
- **HTML :** `htmlspecialchars`, avec `ENT_QUOTES`. Demande-toi pourquoi `strip_tags` n'est pas la bonne réponse.
- **Le lien :** échapper ne suffit pas, `javascript:alert(1)` ne contient aucun caractère spécial. Il faut une liste de ce qui est **permis**.
- **Le jeton :** `mt_rand` est fait pour les jeux, pas pour la sécurité. Cherche une source aléatoire sûre, et `hash_equals` pour comparer.
- **`==` en PHP :** `'0e12345' == '0e99999'` vaut `true`. Prends l'habitude de `===`.

## Pour aller plus loin (non testé)

- `connecter` répond plus vite quand le pseudo n'existe pas : un pirate peut deviner les comptes. Comment l'éviter ?
- Ajoute un en-tête `Content-Security-Policy`, la deuxième ligne de défense contre le XSS.

N'essaie ces attaques que sur ton propre code, ou là où tu en as l'autorisation.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [Les requêtes préparées avec PDO](https://www.php.net/manual/fr/pdo.prepared-statements.php), en français
- [`password_hash`](https://www.php.net/manual/fr/function.password-hash.php), en français
- [OWASP — Prévenir le XSS](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html), en anglais
