"""Day 14 tests: import the participant's calculette.py and check calcule() and ErreurCalcul.

Each test runs with a time limit (an interval timer raising a BaseException, so `except Exception` in the
participant's code cannot swallow it).
"""
import ast
import importlib.util
import math
import os
import random
import signal
import sys
import time
from pathlib import Path

M = None
FORBIDDEN_CALLS = {'eval', 'exec', 'compile', '__import__'}
FORBIDDEN_MODULES = {'ast', 'importlib', 'builtins', 'sympy', 'numexpr', 'numpy', 'pandas', 'operator', 'subprocess'}


class TempsEcoule(BaseException):
    pass


def on_alarm(signum, frame):
    raise TempsEcoule()


def show(value):
    return f'{value!r} ({type(value).__name__})'


def call(expr, variables):
    return M.calcule(expr) if variables is None else M.calcule(expr, variables)


def value_problem(expr, expected, variables=None, how=None):
    """None if calcule(expr) gives `expected`, else a one-line explanation."""
    shown = f'calcule({expr!r}' + (f', {variables!r})' if variables is not None else ')')
    try:
        got = call(expr, variables)
    except TempsEcoule:
        raise
    except RecursionError:
        return f'{shown} : RecursionError, trop d\'appels imbriqués'
    except Exception as err:
        return f'{shown} : {type(err).__name__} « {err} », il fallait {expected!r}' + (f'\n    lue comme : {how}' if how else '')
    if isinstance(got, bool) or not isinstance(got, (int, float)) or not math.isclose(got, expected, rel_tol=1e-9, abs_tol=1e-9):
        return f'{shown} donne {show(got)}, il fallait {expected!r}' + (f'\n    lue comme : {how}' if how else '')
    return None


def expect_values(cases, variables=None):
    problems = [p for p in (value_problem(e, v, variables) for e, v in cases) if p]
    if problems:
        raise AssertionError('\n'.join(problems[:8]) + (f'\n… et {len(problems) - 8} autres' if len(problems) > 8 else ''))


# ---------- tests ----------

def t_import(solution):
    global M
    path = solution / 'calculette.py'
    if not path.is_file():
        raise AssertionError(f'fichier calculette.py introuvable dans {solution}.')
    spec = importlib.util.spec_from_file_location('calculette', path)
    module = importlib.util.module_from_spec(spec)
    sys.path.insert(0, str(solution))
    try:
        spec.loader.exec_module(module)
    except TempsEcoule:
        raise
    except Exception as err:
        raise AssertionError(f'l\'import de calculette.py échoue : {type(err).__name__} « {err} »') from None
    finally:
        sys.path.remove(str(solution))
    problems = []
    if not callable(getattr(module, 'calcule', None)):
        problems.append('pas de fonction calcule(expression, variables=None)')
    erreur = getattr(module, 'ErreurCalcul', None)
    if not (isinstance(erreur, type) and issubclass(erreur, Exception)):
        problems.append('pas de classe ErreurCalcul, qui hérite d\'Exception')
    if problems:
        raise AssertionError('Il manque :\n' + '\n'.join(f'- {p}' for p in problems))
    M = module


def t_no_eval(solution):
    source = (solution / 'calculette.py').read_text(encoding='utf-8')
    tree = ast.parse(source)
    problems = []
    for node in ast.walk(tree):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id in FORBIDDEN_CALLS:
            problems.append(f'ligne {node.lineno} : {node.func.id}()')
        if isinstance(node, ast.Import):
            problems += [f'ligne {node.lineno} : import {a.name}' for a in node.names if a.name.split('.')[0] in FORBIDDEN_MODULES]
        if isinstance(node, ast.ImportFrom) and (node.module or '').split('.')[0] in FORBIDDEN_MODULES:
            problems.append(f'ligne {node.lineno} : from {node.module} import …')
    if problems:
        raise AssertionError('Aujourd\'hui, c\'est toi qui lis l\'expression : pas de eval, ni de module qui le fait à ta place.\n' +
                             '\n'.join(f'- {p}' for p in problems))


def t_numbers(solution):
    expect_values([('42', 42), ('1 + 2', 3), ('7 - 10', -3), ('2.5 * 4', 10), ('7 / 2', 3.5), ('3*4', 12),
                   ('  8   -2 ', 6), ('0.25 + 0.5', 0.75), ('1000000 * 1000000', 10**12), ('10 / 4', 2.5)])


def t_priorities(solution):
    expect_values([('2 + 3 * 4', 14), ('2 * 3 + 4', 10), ('10 - 4 - 3', 3), ('100 / 10 / 5', 2),
                   ('2 * 3 + 4 * 5', 26), ('20 - 6 / 2 * 3', 11), ('1 - 2 + 3 - 4 + 5', 3), ('8 / 4 * 2', 4)])


def t_parentheses(solution):
    expect_values([('(2 + 3) * 4', 20), ('((1))', 1), ('2 * (3 + (4 - 1)) / 3', 4), ('(10 - 4) - 3', 3),
                   ('10 - (4 - 3)', 9), ('(8 / (4 * 2))', 1), ('(' * 100 + '1 + 1' + ')' * 100, 2)])


def t_unary(solution):
    expect_values([('-3', -3), ('--3', 3), ('2 * -3', -6), ('-(2 + 3)', -5), ('4 - -1', 5), ('-2 * -2', 4),
                   ('-(-(4))', 4), ('10 / -4', -2.5)])


def t_power(solution):
    expect_values([('2 ^ 10', 1024), ('2 ^ 3 ^ 2', 512), ('2 * 3 ^ 2', 18), ('-2 ^ 2', -4), ('(-2) ^ 2', 4),
                   ('2 ^ -1', 0.5), ('(2 ^ 3) ^ 2', 64), ('4 ^ 0.5', 2), ('10 - 2 ^ 3', 2)])


def t_variables(solution):
    expect_values([('prix * quantite', 10), ('rennes + 1', 10), ('épaisseur * 2', 1.5), ('_bonus + x_2', 7),
                   ('-rennes ^ 2', -81), ('(rennes - 1) / quantite', 2)],
                  {'prix': 2.5, 'quantite': 4, 'rennes': 9, 'épaisseur': 0.75, '_bonus': 5, 'x_2': 2})


ERRORS = [
    ('2 # 3', 2, None, 'un caractère inconnu'),
    ('2 +', 3, None, 'l\'expression s\'arrête trop tôt : la position est la fin du texte'),
    ('', 0, None, 'une expression vide'),
    ('   ', 3, None, 'que des espaces'),
    ('2 * * 3', 4, None, 'un opérateur à la place d\'un nombre'),
    ('(2 + 3', 6, None, 'une parenthèse jamais fermée'),
    ('2 + 3)', 5, None, 'une parenthèse fermante en trop'),
    ('2 3', 2, None, 'deux nombres sans opérateur'),
    ('1.2.3', 3, None, 'un point de trop'),
    ('()', 1, None, 'des parenthèses vides'),
    ('2 ^', 3, None, 'une puissance sans exposant'),
    ('4 + )', 4, None, 'une parenthèse fermante à la place d\'un nombre'),
    ('+3', 0, None, 'un plus unaire (seul le moins existe)'),
    ('lutins + 1', 0, None, 'une variable inconnue (aucune variable donnée)'),
    ('1 + nains', 4, {'lutins': 3}, 'une variable inconnue'),
    ('1 / (2 - 2)', 2, None, 'une division par zéro : la position du /'),
    ('3 * 2 / 0', 6, None, 'une division par zéro'),
]


def t_errors(solution):
    problems = []
    for expr, position, variables, what in ERRORS:
        shown = f'calcule({expr!r}' + (f', {variables!r})' if variables is not None else ')')
        try:
            got = call(expr, variables)
        except TempsEcoule:
            raise
        except M.ErreurCalcul as err:
            if getattr(err, 'position', None) != position:
                problems.append(f'{shown} ({what}) : ErreurCalcul avec position = {getattr(err, "position", "(absente)")!r}, '
                                f'il fallait {position}\n    {expr}\n    {" " * position}^')
            elif not str(err).strip():
                problems.append(f'{shown} ({what}) : ErreurCalcul sans message')
        except RecursionError:
            problems.append(f'{shown} ({what}) : RecursionError au lieu de ErreurCalcul')
        except Exception as err:
            problems.append(f'{shown} ({what}) : {type(err).__name__} « {err} » au lieu de ErreurCalcul')
        else:
            problems.append(f'{shown} ({what}) : renvoie {show(got)} au lieu de lever ErreurCalcul')
    if problems:
        raise AssertionError('\n'.join(problems[:8]) + (f'\n… et {len(problems) - 8} autres' if len(problems) > 8 else ''))


# ---------- random expressions ----------

NAMES = ['rennes', 'lutins', 'épaisseur', 'x', 'prix_unitaire', '_bonus', 'Nœud2']
PREC = {'+': 1, '-': 1, '*': 2, '/': 2, 'neg': 3, '^': 4, 'atom': 5}


def gen(rng, depth, variables):
    """(tokens, value, fully parenthesized text, precedence)."""
    if depth == 0 or rng.random() < 0.25:
        if rng.random() < 0.25:
            name = rng.choice(list(variables))
            return [name], variables[name], name, PREC['atom']
        if rng.random() < 0.3:
            text = f'{rng.randint(0, 30)}.{rng.choice(["5", "25", "75", "1", "05"])}'
            return [text], float(text), text, PREC['atom']
        n = rng.randint(0, 40)
        return [str(n)], n, str(n), PREC['atom']
    kind = rng.random()
    if kind < 0.12:
        tokens, value, full, prec = gen(rng, depth - 1, variables)
        if prec in (1, 2, 4) or rng.random() < 0.1:
            tokens = ['('] + tokens + [')']
        return ['-'] + tokens, -value, f'(-{full})', PREC['neg']
    if kind < 0.22:
        tokens, value, full, prec = gen(rng, depth - 1, variables)
        if prec < PREC['atom'] or rng.random() < 0.1:
            tokens = ['('] + tokens + [')']
        e = rng.randint(0, 3)
        if abs(value) > 1000:
            raise ValueError('too big')
        return tokens + ['^', str(e)], value ** e, f'({full} ^ {e})', PREC['^']
    op = rng.choice('+-*/')
    lt, lv, lf, lp = gen(rng, depth - 1, variables)
    rt, rv, rf, rp = gen(rng, depth - 1, variables)
    if lp < PREC[op] or rng.random() < 0.08:
        lt = ['('] + lt + [')']
    if rp <= PREC[op] or rng.random() < 0.08:
        rt = ['('] + rt + [')']
    if op == '/':
        if abs(rv) < 1e-3:
            raise ValueError('division by zero')
        value = lv / rv
    else:
        value = {'+': lv + rv, '-': lv - rv, '*': lv * rv}[op]
    if abs(value) > 1e12:
        raise ValueError('too big')
    return lt + [op] + rt, value, f'({lf} {op} {rf})', PREC[op]


def t_random(solution):
    seed = int(os.environ.get('SEED') or random.randrange(1, 10**6))
    rng = random.Random(seed)
    problems, done = [], 0
    while done < 300:
        variables = {n: rng.choice([rng.randint(0, 12), rng.randint(1, 40) / 4]) for n in rng.sample(NAMES, 4)}
        try:
            tokens, value, full, _ = gen(rng, rng.randint(1, 6), variables)
        except ValueError:
            continue
        done += 1
        expr = tokens[0]
        for t in tokens[1:]:
            expr += rng.choice(['', ' ', ' ', '  ']) + t
        p = value_problem(expr, value, variables, how=full)
        if p:
            problems.append(p)
    if problems:
        raise AssertionError(f'{len(problems)} expressions sur 300 donnent un mauvais résultat :\n' + '\n'.join(problems[:5]) +
                             f'\nPour rejouer les mêmes : SEED={seed} ./scripts/check.sh 14 <ton-login> --native')


def t_long(solution):
    n = 10_000
    expr = ' '.join(f'{"+" if i % 3 else "-"} {i % 7 + 1}' if i else '1' for i in range(n))
    expected = 1 + sum((i % 7 + 1) * (1 if i % 3 else -1) for i in range(1, n))
    start = time.perf_counter()
    p = value_problem(expr, expected)
    if p:
        raise AssertionError(f'Une expression de {n} termes ({len(expr)} caractères) : {p.split(" : ", 1)[-1][:300]}\n'
                             'Les additions s\'enchaînent avec une boucle, pas avec un appel récursif par terme.')
    if time.perf_counter() - start > 5:
        raise AssertionError(f'{n} termes en {time.perf_counter() - start:.1f} s : il faut moins de 5 s.')


TESTS = [
    ('calculette.py s\'importe : calcule et ErreurCalcul', t_import),
    ('sans eval : c\'est toi qui lis l\'expression', t_no_eval),
    ('les nombres et les quatre opérations', t_numbers),
    ('les priorités, et de gauche à droite à priorité égale', t_priorities),
    ('les parenthèses', t_parentheses),
    ('le moins devant un nombre ou une parenthèse', t_unary),
    ('la puissance : prioritaire, et de droite à gauche', t_power),
    ('les variables', t_variables),
    ('les erreurs : ErreurCalcul, avec la position du problème', t_errors),
    ('300 expressions aléatoires', t_random),
    ('une expression de 10 000 termes', t_long),
]


def main():
    solution = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_calculette.py <solution-dir>', file=sys.stderr)
        return 2
    signal.signal(signal.SIGALRM, on_alarm)
    passed = failed = skipped = 0
    for name, fn in TESTS:
        if M is None and fn is not t_import:
            skipped += 1
            print(f'﹣ {name} # SKIP calculette.py ne s\'importe pas')
            continue
        try:
            signal.setitimer(signal.ITIMER_REAL, 20)
            try:
                fn(solution)
            finally:
                signal.setitimer(signal.ITIMER_REAL, 0)
        except TempsEcoule:
            failed += 1
            print(f'✖ {name}\n  le test tourne encore après 20 s : une boucle qui n\'avance pas ?')
        except AssertionError as err:
            failed += 1
            print(f'✖ {name}')
            for line in str(err).split('\n'):
                print(f'  {line}')
        else:
            passed += 1
            print(f'✔ {name}')
    print(f'ℹ tests {len(TESTS)}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print(f'ℹ skipped {skipped}')
    return 1 if failed or skipped else 0


if __name__ == '__main__':
    sys.exit(main())
