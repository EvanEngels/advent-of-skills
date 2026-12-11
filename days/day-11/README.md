# Jour 11 — La page de l'atelier

> **Techno :** HTML · **Difficulté :** ⭐ · **Durée :** ~30 min
> **Skill à la clé :** *HTML sémantique et accessible — la bonne balise pour chaque rôle (`header`, `main`, `nav`, `button`, `label`…), des formulaires utilisables au clavier, au téléphone et avec un lecteur d'écran.*

## Pourquoi c'est utile

Une page faite de `<div>` s'affiche très bien… pour qui voit l'écran et tient une souris. Pour un lecteur d'écran, un `<div>` cliquable n'est pas un bouton, un champ sans `<label>` n'a pas de nom, et une page sans titres n'a pas de plan. Au clavier, on ne peut même pas atteindre le faux bouton.

Le HTML sémantique règle tout ça gratuitement, sans une ligne de JavaScript. Il améliore aussi le référencement et l'expérience sur téléphone. Depuis le 28 juin 2025, l'European Accessibility Act en fait une **obligation légale** pour de nombreux services en ligne en Europe (e-commerce, banque, transport…) : c'est devenu une compétence qu'on te demandera.

## Ce que tu dois faire

Lutin Pressé a codé la page « Écrire au Père Noël » le 23 décembre à 23 h 58. Elle s'affiche, mais elle est inutilisable pour beaucoup d'enfants. **Répare-la**, dans `solutions/day-11/<ton-login>/index.html`.

Le dossier [`starter/`](starter) contient sa page (`index.html`), sa feuille de style (`style.css`, que tu n'as pas besoin de toucher) et l'image du sapin (`sapin.svg`).

```bash
mkdir -p solutions/day-11/<ton-login>
```

```bash
cp days/day-11/starter/* solutions/day-11/<ton-login>/
```

Ouvre `index.html` dans ton navigateur, puis essaie de remplir le formulaire **sans la souris**, avec `Tab` et `Entrée` : tu verras vite le problème. Le CSS stylise à la fois les classes de Lutin Pressé et les vraies balises : la page garde son allure pendant que tu la répares.

## Les règles exactes

**L'en-tête du document**

- La première ligne est `<!DOCTYPE html>`.
- `<html lang="fr">`.
- Dans le `<head>` : `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width, initial-scale=1">` et un `<title>` non vide.

**Les balises**

- Chaque balise ouverte est **fermée explicitement**, dans le bon ordre : `<p>…</p>`, jamais un `<p>` laissé ouvert. Seuls les éléments vides (`<img>`, `<input>`, `<meta>`, `<link>`, `<br>`…) n'ont pas de balise fermante.

**La structure**

- Un `<header>` (l'en-tête avec le sapin, le titre et le menu dans un `<nav>`), un seul `<main>` (le contenu) et un `<footer>` (le pied de page).
- **Exactement un `<h1>`** : le titre de la page.
- Les titres ne **sautent pas de niveau** : après un `<h1>` vient un `<h2>`, pas un `<h3>`. Le texte en gras des questions est un vrai titre.
- Le `<form>` est dans le `<main>`.

**Les images** : chaque `<img>` a un attribut `alt`. Ici, le sapin illustre la page : décris-le.

**Le formulaire**, un seul `<form>`, contient ces champs (le `name` est imposé) :

| `name` | Champ | Contraintes |
|---|---|---|
| `prenom` | `<input type="text">` | obligatoire (`required`) |
| `age` | `<input type="number">` | `min="1"` et `max="12"` |
| `email` | `<input type="email">` | obligatoire |
| `cadeau` | `<select>` | obligatoire, avec au moins 4 `<option>` qui ont une `value` : Lego, vélo, livre, luge |
| `sage` | `<input type="checkbox">` | |

**Les étiquettes** : chaque champ a une étiquette, un `<label for="…">` relié à l'`id` du champ. Un `placeholder` ne compte pas : il disparaît dès qu'on écrit. Deux éléments n'ont jamais le même `id`.

**Les boutons et les liens**

- Le formulaire s'envoie avec un `<button type="submit">` qui a un texte. Aucun `<div>` ou `<span>` avec un `onclick`.
- Chaque lien a un `href` et un texte qui dit **où il mène**, même lu seul : pas de « clique ici », « ici » ou « en savoir plus ».
- Le `<footer>` contient un lien vers le repo de l'Advent of Skills.

## Comment c'est testé

Les tests lisent ton `index.html` avec un analyseur HTML, sans navigateur. Seul ce fichier compte : `style.css` et `sapin.svg` ne sont pas testés.

| Test | Ce qui est vérifié |
|---|---|
| Lecture | `index.html` existe et est en UTF-8. |
| En-tête du document | Doctype, `lang`, `charset`, `viewport`, `<title>`. |
| Balises | Chaque balise est fermée, dans le bon ordre. |
| Structure | `header`, `main`, `footer`, un seul `h1`, aucun niveau de titre sauté, le formulaire dans `main`. |
| Images | Un `alt` sur chaque image, et un `alt` descriptif pour le sapin. |
| Formulaire | Les cinq champs, avec le bon élément, le bon `type` et leurs contraintes. |
| Étiquettes | Un `<label>` pour chaque champ, des `id` uniques, aucun `for` qui pointe dans le vide. |
| Boutons et liens | Un vrai bouton d'envoi, pas de `onclick` sur un `div`, des liens avec une destination et un texte clair, un lien dans le pied de page. |

Quand un test échoue, la sortie liste chaque problème avec sa ligne dans ton fichier.

## Tester

```bash
./scripts/check.sh 11 <ton-login>
```

## Indices (sans spoiler)

- **Commence par le haut :** l'en-tête du document se règle en quatre lignes.
- **Un `<div>` par rôle :** chaque `div` de Lutin Pressé a un vrai nom en HTML. Regarde ses classes (`entete`, `titre`, `menu`, `contenu`, `pied`…), elles disent ce qu'il voulait faire.
- **Un label et son champ** se relient par `for` et `id`, qui doivent être **identiques** : une faute de frappe, et le lien est cassé sans que rien ne se voie à l'écran. Clique sur le texte d'un label : si le curseur va dans le champ, c'est relié.
- **Une case à cocher** aussi a besoin de son `<label>`. Bonus : cliquer sur le texte coche la case.
- **Un `<select>` obligatoire** commence souvent par une option vide (`<option value="">Choisis…</option>`) : tant qu'elle est choisie, le formulaire refuse de partir.
- **Un `<button>` dans un `<form>`** envoie le formulaire avec la souris, `Entrée` ou `Espace`, sans JavaScript.
- **Teste avec ton navigateur :** remplis le formulaire au clavier, et ouvre l'onglet « Accessibilité » des outils de développement (clic droit, Inspecter) pour voir le nom que chaque élément reçoit.

## Pour aller plus loin (non testé)

- Passe ta page dans [WAVE](https://wave.webaim.org/) ou dans l'onglet Lighthouse de Chrome, catégorie « Accessibilité » : vise 100.
- Ajoute un lien « Aller au contenu » invisible jusqu'à ce qu'on appuie sur `Tab`, qui saute directement au `<main>`.
- Active le lecteur d'écran de ton système (VoiceOver sur Mac avec `Cmd+F5`, Narrateur sur Windows avec `Ctrl+Win+Entrée`) et parcours ta page les yeux fermés.

## Besoin d'aide ?

Pose ta question dans le fil du jour des [Discussions](https://github.com/EvanEngels/advent-of-skills/discussions), avec la sortie de `check.sh`.

## Ressources

- [MDN — HTML : une bonne base pour l'accessibilité](https://developer.mozilla.org/fr/docs/Learn_web_development/Core/Accessibility/HTML), en français
- [MDN — `<label>`](https://developer.mozilla.org/fr/docs/Web/HTML/Reference/Elements/label)
- [MDN — Structurer le contenu avec les titres](https://developer.mozilla.org/fr/docs/Web/HTML/Reference/Elements/Heading_Elements)
