"""Jour 14 — la calculette du Père Noël.

    python3 calculette.py "2 * (3 + 4) ^ 2"

Le bas du fichier est déjà écrit : il calcule l'expression passée en argument, ou montre où est l'erreur.
"""


class ErreurCalcul(Exception):
    """Une expression invalide : `position` est l'indice, dans le texte, du caractère qui pose problème."""

    def __init__(self, message, position):
        super().__init__(f'{message} (position {position})')
        self.message = message
        self.position = position


def decoupe(expression):
    """Découpe le texte en jetons : nombres, noms, opérateurs et parenthèses, chacun avec sa position."""
    # TODO : parcourir le texte caractère par caractère.
    raise ErreurCalcul('pas encore écrit', 0)


def calcule(expression, variables=None):
    """La valeur de l'expression. Lève ErreurCalcul si elle est invalide."""
    # TODO : découper, puis lire les jetons en respectant les priorités (voir les indices du README).
    raise ErreurCalcul('pas encore écrit', 0)


if __name__ == '__main__':
    import sys
    try:
        print(calcule(' '.join(sys.argv[1:])))
    except ErreurCalcul as erreur:
        texte = ' '.join(sys.argv[1:])
        print(texte, file=sys.stderr)
        print(' ' * erreur.position + '^ ' + erreur.message, file=sys.stderr)
        sys.exit(1)
