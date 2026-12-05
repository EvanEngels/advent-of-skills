"""Day 5 tests: load the participant's neige.py and compare etape() with the reference rules.

The fixed grids each target one rule. The random grids change on every run (SEED=<n> replays a
run) and are played for many steps, so a function tuned for the fixed grids can't pass.
"""
import contextlib
import copy
import importlib.util
import io
import os
import random
import signal
import sys
import traceback
from pathlib import Path

FLAKE, WALL, EMPTY = '*', '#', '.'
CALL_TIME_LIMIT_S = 5
RANDOM_GRIDS = 3
RANDOM_STEPS = 60


# ---------- the reference rules ----------

def reference_step(grid):
    """Bottom row to top row, left to right within a row: each flake falls one cell if it can,
    otherwise slides down-left, otherwise down-right, otherwise stays. The edges block."""
    g = [list(row) for row in grid]
    for r in range(len(g) - 2, -1, -1):
        width = len(g[r])
        for c in range(width):
            if g[r][c] != FLAKE:
                continue
            for dc in (0, -1, 1):
                nc = c + dc
                if 0 <= nc < width and g[r + 1][nc] == EMPTY:
                    g[r + 1][nc] = FLAKE
                    g[r][c] = EMPTY
                    break
    return [''.join(row) for row in g]


# ---------- random grids ----------

def random_grid(rng):
    height, width = rng.randint(12, 20), rng.randint(20, 40)
    g = [[EMPTY] * width for _ in range(height)]
    # A few platforms (roofs, branches) with gaps between them.
    for _ in range(rng.randint(3, 7)):
        r = rng.randint(height // 3, height - 2)
        c = rng.randint(0, width - 4)
        for x in range(c, min(width, c + rng.randint(2, 8))):
            g[r][x] = WALL
    # Single-cell obstacles: a flake above one must choose a diagonal.
    for _ in range(rng.randint(3, 6)):
        g[rng.randint(height // 2, height - 1)][rng.randint(1, width - 2)] = WALL
    # Snow, denser at the top.
    for r in range(height - 1):
        density = 0.35 if r < height // 2 else 0.1
        for c in range(width):
            if g[r][c] == EMPTY and rng.random() < density:
                g[r][c] = FLAKE
    # Forced on every grid: a flake against each edge, blocked below and inward. Its only "free"
    # cell is on the other side of the grid, where a negative index (or a modulo) would send it.
    r = height - 4
    g[r][0] = FLAKE
    g[r + 1][0] = g[r + 1][1] = WALL
    g[r + 1][width - 1] = EMPTY
    r = height - 6
    g[r][width - 1] = FLAKE
    g[r + 1][width - 1] = g[r + 1][width - 2] = WALL
    g[r + 1][0] = EMPTY
    # Forced: a flake above a lone obstacle with both diagonals free, mid-air.
    r, c = height // 2, width // 2
    g[r][c] = FLAKE
    g[r + 1][c] = WALL
    g[r + 1][c - 1] = EMPTY
    g[r + 1][c + 1] = EMPTY
    return [''.join(row) for row in g]


# ---------- calling the participant's code ----------

class Timeout(Exception):
    pass


def _alarm(signum, frame):
    raise Timeout()


class CallError(AssertionError):
    pass


def guarded(what, fn, *args):
    """Run fn with a time limit, swallow its prints, and turn crashes into readable failures."""
    signal.signal(signal.SIGALRM, _alarm)
    signal.alarm(CALL_TIME_LIMIT_S)
    try:
        with contextlib.redirect_stdout(io.StringIO()):
            return fn(*args)
    except Timeout:
        raise CallError(f'{what} a dépassé {CALL_TIME_LIMIT_S} s (boucle infinie ?).') from None
    except Exception as err:
        tb = traceback.extract_tb(err.__traceback__)
        where = next((f' (neige.py, ligne {f.lineno})' for f in reversed(tb) if f.filename.endswith('neige.py')), '')
        raise CallError(f'{what} a planté : {type(err).__name__}: {err}{where}.') from None
    finally:
        signal.alarm(0)


def load(solution):
    path = solution / 'neige.py'
    if not path.is_file():
        raise AssertionError('fichier neige.py introuvable.')
    spec = importlib.util.spec_from_file_location('neige', path)
    module = importlib.util.module_from_spec(spec)
    try:
        guarded('le chargement de neige.py', spec.loader.exec_module, module)
    except CallError as err:
        raise AssertionError(
            f"{err}\nSi neige.py lance une animation, mets-la sous `if __name__ == '__main__':`.") from None
    etape = getattr(module, 'etape', None)
    if not callable(etape):
        raise AssertionError('neige.py ne définit pas de fonction etape(grille).')
    return etape


def call(etape, grid):
    result = guarded('etape()', etape, list(grid))
    if not isinstance(result, list) or not all(isinstance(row, str) for row in result):
        raise AssertionError(
            f'etape() doit renvoyer une liste de chaînes (list[str]), elle a renvoyé {type(result).__name__} : {short(result)}.')
    return result


def short(value):
    text = repr(value)
    return text if len(text) <= 120 else text[:120] + '…'


def show(grid):
    return '\n'.join('    ' + row for row in grid)


def compare(got, expected, label):
    if got == expected:
        return
    if len(got) != len(expected) or any(len(a) != len(b) for a, b in zip(got, expected)):
        raise AssertionError(f'{label} : la grille renvoyée n\'a pas la même taille que celle reçue.')
    r = next(i for i, (a, b) in enumerate(zip(got, expected)) if a != b)
    raise AssertionError(
        f'{label} : ligne {r} = « {got[r]} », attendu « {expected[r]} ».\n'
        f'  Obtenu :\n{show(got)}\n  Attendu :\n{show(expected)}')


def expect_steps(etape, grid, steps, label):
    expected = grid
    got = grid
    for i in range(1, steps + 1):
        expected = reference_step(expected)
        got = call(etape, got)
        compare(got, expected, f'{label}, étape {i}' if steps > 1 else label)
    return got


# ---------- tests ----------

def t_fall(etape, ctx):
    grid = ['.....',
            '..*..',
            '.....',
            '.....',
            '*....']
    expect_steps(etape, grid, 1, 'un flocon en l\'air, après une étape')
    expect_steps(etape, grid, 4, 'le même flocon, étape après étape jusqu\'au sol')


def t_slide(etape, ctx):
    cases = [
        (['..*..', '..#..', '.....'], 'obstacle dessous, les deux diagonales libres'),
        (['..*..', '.##..', '.....'], 'obstacle dessous et à gauche'),
        (['..*..', '.###.', '.....'], 'bloqué dessous et des deux côtés'),
    ]
    for grid, label in cases:
        expect_steps(etape, grid, 1, label)


def t_edges(etape, ctx):
    cases = [
        (['*...', '##..'], 'au bord gauche, bloqué dessous et à droite'),
        (['...*', '..##'], 'au bord droit, bloqué dessous et à gauche'),
    ]
    for grid, label in cases:
        expect_steps(etape, grid, 1, label)


def t_stack(etape, ctx):
    grid = ['..*..',
            '..*..',
            '..*..',
            '.....',
            '.....']
    expect_steps(etape, grid, 1, 'trois flocons empilés en l\'air, après une étape')


def t_input(etape, ctx):
    grid = ['.*..*.',
            '..#...',
            '......']
    original = copy.deepcopy(grid)
    guarded('etape()', etape, grid)
    if grid != original:
        raise AssertionError(
            'etape() a modifié la grille reçue. Elle doit renvoyer une nouvelle grille et laisser l\'ancienne intacte.\n'
            f'  Avant :\n{show(original)}\n  Après l\'appel :\n{show(grid)}')


def t_random(etape, ctx):
    rng = ctx['rng']
    for i in range(1, RANDOM_GRIDS + 1):
        grid = random_grid(rng)
        try:
            expect_steps(etape, grid, RANDOM_STEPS, f'grille aléatoire n°{i}')
        except AssertionError as err:
            seed = ctx['seed']
            raise AssertionError(f'{err}\n  (graine {seed} : SEED={seed} ./scripts/check.sh 5 <ton-login> --native rejoue ces grilles)') from None


TESTS = [
    ('un flocon tombe d\'une case par étape, puis reste au sol', t_fall),
    ('un flocon bloqué glisse en diagonale : à gauche d\'abord, sinon à droite', t_slide),
    ('les bords bloquent : un flocon ne passe jamais de l\'autre côté', t_edges),
    ('une pile de flocons en l\'air descend d\'un bloc', t_stack),
    ('la grille reçue n\'est pas modifiée', t_input),
    (f'{RANDOM_GRIDS} grilles aléatoires, {RANDOM_STEPS} étapes chacune', t_random),
]
LOAD_TEST = 'neige.py se charge et définit etape(grille)'


def main():
    solution = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_neige.py <solution-dir>', file=sys.stderr)
        return 2
    sys.dont_write_bytecode = True
    seed = int(os.environ.get('SEED') or int.from_bytes(os.urandom(4), 'big'))
    ctx = {'seed': seed, 'rng': random.Random(seed)}

    passed = failed = skipped = 0

    def report(name, err):
        nonlocal passed, failed
        if err is None:
            passed += 1
            print(f'✔ {name}')
        else:
            failed += 1
            print(f'✖ {name}')
            for line in str(err).split('\n'):
                print(f'  {line}')

    try:
        etape = load(solution)
        report(LOAD_TEST, None)
    except AssertionError as err:
        etape = None
        report(LOAD_TEST, err)

    for name, fn in TESTS:
        if etape is None:
            skipped += 1
            print(f'﹣ {name} # SKIP neige.py ne se charge pas')
            continue
        try:
            fn(etape, ctx)
        except AssertionError as err:
            report(name, err)
        else:
            report(name, None)

    print(f'ℹ tests {len(TESTS) + 1}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print(f'ℹ skipped {skipped}')
    return 1 if failed or skipped else 0


if __name__ == '__main__':
    sys.exit(main())
