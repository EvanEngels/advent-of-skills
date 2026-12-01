# Contribuer une solution

## Les règles d'une PR

Pour que la CI accepte une PR, il faut que :

- **elle ne touche qu'un seul dossier** : `solutions/day-XX/<ton-login-github>/` ;
- **le dossier porte exactement ton login GitHub** (celui qui ouvre la PR) ;
- **le jour soit déjà débloqué** (il existe dans `days/`) ;
- **les tests du jour passent**.

Elle refuse aussi :

- les liens symboliques ;
- les fichiers de plus de 1 Mo ;
- `node_modules/`, `target/`, binaires compilés et autres artefacts de build (ajoute un `.gitignore` dans ton dossier si besoin).

## Tester en local

```bash
./scripts/check.sh <jour> <ton-login>          # ex : ./scripts/check.sh 1 octocat
./scripts/check.sh <jour> <ton-login> --docker # dans le même conteneur que la CI
./scripts/check.sh <jour> <ton-login> --native # avec ta toolchain locale
```

Par défaut, le script utilise Docker s'il tourne et ta toolchain locale sinon.

## Comment la CI exécute ton code

Ton code est lancé dans un conteneur jetable : sans réseau (sauf si l'exercice en a besoin), avec une mémoire et un CPU limités, et ton dossier monté en lecture seule. Le workflow n'a accès à aucun secret. Les scripts de test viennent toujours de `main`, jamais de ta PR.

## Demander de l'aide, signaler un problème

Pour une question ou un blocage, passe par les [Discussions (Q&A)](https://github.com/EvanEngels/advent-of-skills/discussions/categories/q-a). Pour un vrai bug dans une quête (test faux, énoncé contradictoire), [ouvre une issue](https://github.com/EvanEngels/advent-of-skills/issues/new/choose) avec le modèle prévu. Les PR qui modifient `days/` ne sont pas acceptées depuis un fork : propose plutôt le correctif dans l'issue.
