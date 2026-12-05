"""Jour 5 — la neige qui tombe.

Écris etape(grille) : elle reçoit la grille, une liste de chaînes de même longueur, et renvoie
une NOUVELLE grille après une étape de chute. Les règles exactes sont dans le README du jour.

Pour voir ta neige tomber :  python3 anime.py
Pour lancer les tests :      ./scripts/check.sh 5 <ton-login>
"""

FLOCON, OBSTACLE, VIDE = '*', '#', '.'


def etape(grille):
    # TODO : faire tomber chaque flocon d'une case, en suivant les règles du README.
    return list(grille)


if __name__ == '__main__':
    # Un petit essai à la main : python3 neige.py
    essai = ['..*..',
             '..#..',
             '.....']
    for ligne in etape(essai):
        print(ligne)
