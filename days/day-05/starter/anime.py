"""Jour 5 — l'animation. Ce fichier est fourni, tu n'as pas besoin de le modifier.

    python3 anime.py              # Ctrl+C pour arrêter
    python3 anime.py --vitesse 20 --densite 0.2
    python3 anime.py --ascii      # si ton terminal affiche mal les ❄

À chaque image, il fait apparaître des flocons sur la première ligne, appelle TA fonction
etape() de neige.py, puis dessine la grille. Le décor vient de scene.txt : chaque lettre est un
obstacle (# pour etape), la lettre ne sert qu'à choisir sa couleur.
"""
import argparse
import random
import sys
import time
from pathlib import Path

from neige import etape

ICI = Path(__file__).resolve().parent
COULEURS = {'T': 32, 'B': 33, 'M': 31, 'J': 93, 'S': 37}  # sapin, bois, maison, lumières, sol


def charger(chemin):
    lignes = chemin.read_text(encoding='utf-8').splitlines()
    largeur = max(len(ligne) for ligne in lignes)
    lignes = [ligne.ljust(largeur, '.') for ligne in lignes]
    grille = [''.join(ch if ch in '.*' else '#' for ch in ligne) for ligne in lignes]
    couleurs = {(r, c): COULEURS.get(ch, 37)
                for r, ligne in enumerate(lignes) for c, ch in enumerate(ligne) if ch not in '.*'}
    return grille, couleurs


def neiger(grille, rng, densite):
    haut = ''.join('*' if ch == '.' and rng.random() < densite else ch for ch in grille[0])
    return [haut] + list(grille[1:])


def verifier(avant, apres):
    if not isinstance(apres, list) or not all(isinstance(ligne, str) for ligne in apres):
        sys.exit(f'\x1b[0m\x1b[?25h\netape() doit renvoyer une liste de chaînes, elle a renvoyé : {type(apres).__name__}')
    if len(apres) != len(avant) or any(len(a) != len(b) for a, b in zip(apres, avant)):
        sys.exit('\x1b[0m\x1b[?25h\netape() a renvoyé une grille qui n\'a pas la même taille que celle reçue.')


def dessiner(grille, couleurs, flocon, image):
    sortie = ['\x1b[H']
    for r, ligne in enumerate(grille):
        for c, ch in enumerate(ligne):
            if ch == '*':
                sortie.append(f'\x1b[97m{flocon}')
            elif ch == '.':
                sortie.append(' ')
            else:
                sortie.append(f'\x1b[{couleurs.get((r, c), 37)}m█')
        sortie.append('\x1b[0m\n')
    flocons = sum(ligne.count('*') for ligne in grille)
    sortie.append(f'image {image} · {flocons} flocons · Ctrl+C pour arrêter\x1b[K\n')
    sys.stdout.write(''.join(sortie))
    sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser(description='La neige qui tombe.')
    parser.add_argument('--scene', type=Path, default=ICI / 'scene.txt')
    parser.add_argument('--vitesse', type=float, default=10, help='images par seconde (10)')
    parser.add_argument('--densite', type=float, default=0.08, help='probabilité d\'un flocon par case de la 1re ligne (0.08)')
    parser.add_argument('--ascii', action='store_true', help='dessine les flocons avec *')
    args = parser.parse_args()

    grille, couleurs = charger(args.scene)
    rng = random.Random()
    flocon = '*' if args.ascii else '❄'
    sys.stdout.write('\x1b[2J\x1b[?25l')
    image = 0
    try:
        while True:
            grille = neiger(grille, rng, args.densite)
            suivante = etape(grille)
            verifier(grille, suivante)
            grille = suivante
            image += 1
            dessiner(grille, couleurs, flocon, image)
            time.sleep(1 / args.vitesse)
    except KeyboardInterrupt:
        pass
    finally:
        sys.stdout.write('\x1b[0m\x1b[?25h\n')


if __name__ == '__main__':
    main()
