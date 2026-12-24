# Jour 24 — Le grand sapin

> **Techno :** JavaScript · **Difficulté :** ⭐⭐ · **Durée :** ~1 h 15
> **Skill à la clé :** *Dessiner avec du code — générer une image SVG valide et accessible, placer des formes par la géométrie, et maîtriser un hasard reproductible.*

## Pourquoi c'est utile

C'est la dernière case. Pas de tableau à trier aujourd'hui : tu vas **dessiner**.

Un SVG, c'est une image écrite en texte. Les logos, les icônes et la plupart des graphiques que tu vois sur le web en sont. Savoir en générer, c'est pouvoir créer un graphique, un badge ou une carte sans aucune bibliothèque. Et le hasard qu'on peut rejouer grâce à une **graine** sert dans les jeux vidéo, les tests et la génération d'images.

À la fin, tu auras ton propre sapin, unique, à partager.

## Ce que tu dois faire

Dans `solutions/day-24/<ton-login>/sapin.mjs`, exporte une fonction `sapin(options)` qui renvoie un SVG, sous forme de texte :

```js
sapin({ etages: 5, boules: 24, graine: 24, message: 'Joyeux Noël' });
```

Ces valeurs sont aussi celles **par défaut** : `sapin()` donne la même image.

## Les règles exactes

**L'image**

- Une balise `<svg>` avec `xmlns="http://www.w3.org/2000/svg"` et `viewBox="0 0 400 500"`. Le XML doit être valide.
- Elle se suffit à elle-même : pas de `<script>`, de `<foreignObject>` ni d'`<image>`, et aucune adresse extérieure.
- Les formes ci-dessous portent la classe indiquée, avec leurs coordonnées finales : pas d'attribut `transform`. Tout le reste (fond, neige, cadeaux, guirlandes…) est **libre**.

**Le sapin**

| Forme | Classe | Règles |
|---|---|---|
| `<polygon>` | `etage` | Un triangle par étage, centré sur `x = 200`, pointe en haut et base horizontale. Écris-les du haut vers le bas : chacun est plus bas et plus large que le précédent, et ils se **chevauchent**. |
| `<rect>` | `tronc` | Centré sur `x = 200`, moins large que le dernier étage. Il le touche et dépasse en dessous. |
| `<polygon>` | `etoile` | Cinq branches, donc 10 points espacés de 36°, tour à tour loin et près du centre. Centrée sur `x = 200`, une pointe vers le haut, elle touche le sommet du sapin et dépasse au-dessus. |
| `<circle>` | `boule` | Voir plus bas. |
| `<text>` | `message` | Le message. |

**Les boules**

- Exactement le nombre demandé, avec un rayon d'au moins 3.
- Chacune tient **entièrement** dans un étage, et aucune n'en touche une autre.
- Chacune a un attribut `fill`. À partir de 10 boules, il y a au moins 3 couleurs.
- Elles sont écrites après tous les étages, sinon ils les cachent.

**Le message**

- Il s'affiche exactement comme il a été donné, même s'il contient `<`, `&` ou des guillemets.
- Un `<title>`, directement dans `<svg>`, contient le même texte : c'est ce que lit un lecteur d'écran.

**La graine**

- Mêmes options : exactement le même texte. Une autre graine : d'autres places pour les boules.

**Les options invalides** lèvent une `RangeError` : `etages` est un entier de 1 à 10, `boules` un entier de 0 à 60.

## Pour commencer

```bash
mkdir -p solutions/day-24/<ton-login>
```

```bash
cp days/day-24/starter/* solutions/day-24/<ton-login>/
```

```bash
cd solutions/day-24/<ton-login> && node generer.mjs
```

Ouvre `sapin.svg` dans ton navigateur, et recharge la page à chaque essai. Il te faut **Node.js 20 ou plus**, sans aucun paquet npm.

## Comment c'est testé

Le SVG est relu comme du XML, puis chaque règle est vérifiée par le calcul. Ton style, lui, n'est pas noté.

| Test | Ce qui est vérifié |
|---|---|
| Chargement | `sapin.mjs` exporte `sapin`. |
| Image | XML valide, `xmlns` et `viewBox`. |
| Étages | De 1 à 10 étages, centrés, sans trou. |
| Tronc | Centré, accroché, visible. |
| Étoile | Dix points, bien répartis, au sommet. |
| Boules | De 0 à 60, dedans, sans contact, avec des couleurs. |
| Message | Des caractères pièges, dans l'image et dans le `<title>`. |
| Graine | Même graine, même image, et six graines différentes. |
| Options | Huit valeurs refusées. |
| Autonomie | Rien d'extérieur, pas de script. |
| Aléatoire | 80 sapins. En cas d'échec, la sortie donne la graine pour rejouer avec `SEED=… --native`. |

## Tester

```bash
./scripts/check.sh 24 <ton-login>
```

## Indices (sans spoiler)

- **Les axes :** en SVG, `y` augmente vers le **bas**. Un étage plus bas a donc un `y` plus grand.
- **Avance forme par forme :** un étage, puis cinq, puis le tronc. Regarde l'image à chaque étape, c'est tout le plaisir.
- **L'étoile :** `cos` et `sin` placent un point sur un cercle. Dix angles, deux rayons, et `-Math.PI / 2` pour commencer en haut.
- **Placer les boules :** tire une place au hasard, garde-la si elle convient, recommence sinon. Mais que faire quand il n'y a plus de place ? Ta boucle doit pouvoir se terminer.
- **Une boule dans un triangle :** son centre doit être à plus d'un rayon de chacun des trois côtés. Cherche « distance d'un point à une droite ».
- **Le hasard :** utilise seulement le générateur fourni, créé **dans** la fonction. Un seul `Math.random()` et l'image change à chaque appel.
- **Échapper :** cinq caractères à remplacer. Si tu le fais en plusieurs fois, `&` passe en premier.

## Partage ton sapin

Mets ta graine préférée et ton message, puis publie-le. LinkedIn n'accepte pas les fichiers SVG : fais une capture d'écran de l'image. Poste-le aussi dans les [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), pour qu'on ait une forêt.

## Et maintenant ?

Vingt-quatre jours, plus de quinze technos, et du code écrit **à la main**. Bravo, vraiment.

Il te manque des cases ? Elles restent ouvertes après Noël, et chaque quête rapporte son XP. Le badge 🎄 **Calendrier complet** attend ceux qui auront fait les 24. Ta progression est sur le [tableau de jeu](https://advent-of-skills-site.vercel.app/).

Joyeux Noël ! 🎄

## Pour aller plus loin (non testé)

- Fais clignoter les boules avec une animation CSS dans un `<style>`, et coupe-la pour ceux qui préfèrent moins de mouvement (`prefers-reduced-motion`).
- Accroche une guirlande : un `<path>` avec des courbes de Bézier.

## Ressources

- [Tutoriel SVG](https://developer.mozilla.org/fr/docs/Web/SVG/Tutorials/SVG_from_scratch), en français
- [`Math.sin`, `Math.cos` et les angles](https://developer.mozilla.org/fr/docs/Web/JavaScript/Reference/Global_Objects/Math/cos), en français
