# 🎄 Advent of Skills 2026

**24 jours, 24 compétences concrètes, codées à la main.**

🎮 **[Le tableau de jeu en direct](https://advent-of-skills-site.vercel.app/)** : la carte des quêtes, les high scores et ta fiche héros.

Aujourd'hui, tout le monde code avec l'IA. C'est très bien, mais certaines bases s'oublient : démarrer un serveur sans framework, écrire un Dockerfile, faire une requête SQL propre, lire un code HTTP, écrire trois lignes de Bash…

Le principe : **un exercice court par jour, du 1er au 24 décembre**. Chacun donne un skill réel, que tu peux ensuite mettre sur ton CV ou ton profil LinkedIn. Pas besoin de 3 ans de Docker pour savoir faire un Dockerfile : quand tu l'as fait une fois pour de vrai, tu sais le refaire.

- ⏱️ 20 à 45 minutes par jour
- 🔓 Une case se débloque chaque matin vers 6 h (heure de Paris)
- 🧪 Chaque jour a des tests automatiques : tu sais tout de suite si c'est réussi
- 🏆 XP, rangs, badges et leaderboard public
- ✋ **Sans IA pour écrire la solution.** La doc officielle est autorisée (et recommandée). C'est sur l'honneur, et c'est tout l'intérêt.

## 📅 Le calendrier

<!-- CALENDAR:START -->
| | | | | | |
|:-:|:-:|:-:|:-:|:-:|:-:|
| [**01**<br>Node.js<br>⭐](days/day-01) | [**02**<br>Docker<br>⭐⭐](days/day-02) | [**03**<br>SQL<br>⭐⭐](days/day-03) | [**04**<br>Go<br>⭐](days/day-04) | [**05**<br>Python<br>⭐⭐](days/day-05) | [**06**<br>Rust<br>⭐⭐](days/day-06) |
| [**07**<br>Bash<br>⭐](days/day-07) | [**08**<br>TypeScript<br>⭐⭐](days/day-08) | [**09**<br>Regex<br>⭐](days/day-09) | [**10**<br>Java<br>⭐⭐⭐](days/day-10) | [**11**<br>HTML<br>⭐](days/day-11) | [**12**<br>Git<br>⭐⭐](days/day-12) |
| [**13**<br>JavaScript<br>⭐](days/day-13) | [**14**<br>Python<br>⭐⭐](days/day-14) | [**15**<br>Go<br>⭐⭐](days/day-15) | [**16**<br>C<br>⭐⭐⭐](days/day-16) | [**17**<br>Ruby<br>⭐](days/day-17) | [**18**<br>PHP<br>⭐⭐](days/day-18) |
| [**19**<br>C#<br>⭐⭐](days/day-19) | [**20**<br>Node.js<br>⭐⭐](days/day-20) | [**21**<br>Swift<br>⭐⭐⭐](days/day-21) | [**22**<br>Make<br>⭐](days/day-22) | [**23**<br>Rust<br>⭐⭐⭐](days/day-23) | [**24**<br>JavaScript<br>⭐⭐](days/day-24) |
<!-- CALENDAR:END -->

## 🚀 Participer

1. **Fork** ce repo.
2. Crée ton dossier : `solutions/day-01/<ton-pseudo-github>/` (le nom doit être exactement ton login GitHub).
3. Code ta solution en suivant l'énoncé du jour (`days/day-01/README.md`).
4. Vérifie-la en local :
   ```bash
   ./scripts/check.sh 1 <ton-pseudo-github>
   ```
5. Ouvre une **Pull Request** vers `main` : une PR par jour, qui ne touche que ton dossier.
6. La CI relance les tests. Si c'est vert et que la PR est mergée, tu gagnes ton XP et tu apparais dans le leaderboard.

Tu préfères faire les exercices dans ton coin, sans PR ? C'est possible aussi, les tests tournent en local de la même façon.

Le détail des règles est dans [CONTRIBUTING.md](CONTRIBUTING.md).

## 💬 Besoin d'aide ?

- Tu bloques sur une quête ou un test ? Pose ta question dans les [Discussions (Q&A)](https://github.com/EvanEngels/advent-of-skills/discussions/categories/q-a).
- Tu as trouvé un vrai bug dans une quête ? [Ouvre une issue](https://github.com/EvanEngels/advent-of-skills/issues/new/choose).
- Pas de solution complète avant le lendemain : on s'entraide sans spoiler.

## 🎮 XP, rangs et badges

| Difficulté | XP |
|---|---|
| ⭐ Facile | 100 |
| ⭐⭐ Moyen | 150 |
| ⭐⭐⭐ Costaud | 200 |

**Bonus**

- 🥇 **First Blood** : +50 XP pour la première solution mergée du jour.

**Rangs**

| Rang | XP minimum |
|---|---|
| 🌱 Newbie | 0 |
| 🧑‍💻 Junior | 300 |
| 🛠️ Confirmé | 800 |
| 🚀 Senior | 1 500 |
| 🧙 Wizard | 2 500 |

**Badges**

| Badge | Comment l'obtenir |
|---|---|
| 🐣 Premier pas | Réussir une première quête |
| 🥇 First Blood | Être le premier à avoir sa solution mergée sur un jour (+50 XP) |
| ⏰ Lève-tôt | Réussir une quête le jour de sa sortie |
| 🔥 Série de 3 / 5 / 10 | Réussir 3, 5 ou 10 quêtes d'affilée, chacune le jour de sa sortie |
| 💪 Costaud | Réussir une quête ⭐⭐⭐ |
| 🏁 Rattrapage | Réussir une quête après le jour de sa sortie : il n'est jamais trop tard |
| 🌍 Polyglotte | Réussir 5 technos différentes |
| 🎯 Touche-à-tout | Réussir 10 technos différentes |
| 🗓️ Semaine 1 / 2 / 3 | Réussir tous les jours de la semaine (1-7, 8-14, 15-21) |
| 🎄 Calendrier complet | Réussir les 24 jours |

La date qui compte est celle du merge de ta PR, à l'heure de Paris.

## 🏆 Leaderboard

<!-- LEADERBOARD:START -->
| # | Joueur | XP | Jours | Rang | Badges |
|:-:|---|--:|:-:|---|---|
| 🥇 | [@EvanEngels](https://github.com/EvanEngels) | 350 | 2 | 🧑‍💻 Junior | 🐣 🥇×2 ⏰ 🏁 |
| 🥈 | [@MathisZUCCHERO](https://github.com/MathisZUCCHERO) | 100 | 1 | 🌱 Newbie | 🐣 🏁 |
<!-- LEADERBOARD:END -->

## 📜 Licence

Code sous licence [MIT](LICENSE). Énoncés des exercices (`days/*/README.md`) sous licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.fr).
