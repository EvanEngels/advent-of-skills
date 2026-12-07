"""Day 7 tests: run the participant's lutin.sh and compare its output with the reference rules.

The fixed files each target one rule. The random files change on every run (SEED=<n> replays a
run), so a script tuned for the fixed files can't pass.
"""
import os
import random
import re
import shutil
import subprocess
import sys
import tempfile
from collections import Counter
from pathlib import Path

RUN_TIME_LIMIT_S = 5
RANDOM_FILES = 3

# ---------- fixed files ----------

BASE = (
    '# Lettres reçues à l\'atelier le 1er décembre\n'
    'Léa;Paris;vélo\n'
    'Hugo;Lyon;lego\n'
    '\n'
    'Inès;Le Mans;train électrique\n'
    '# Noé a écrit au crayon, à relire\n'
    'Noé;Paris;lego\n'
)

TOP = (
    '# Lettres du 2 décembre\n'
    'Adam;Lille;lego\n'
    'Jade;Nice;vélo\n'
    '#Zoé;Paris;livre\n'
    'Louis;Lyon;jeu de société\n'
    'Emma;Brest;puzzle\n'
    'Lina;Paris;lego\n'
    '\n'
    'Hugo;Lille;vélo\n'
    'Chloé;Nice;livre\n'
    'Gabriel;Lyon;puzzle\n'
    'Noé;Paris;jeu de société\n'
    'Léa;Lyon;lego\n'
    'Inès;Brest;ballon\n'
)

ENFANTS = (
    '# Qui habite où ?\n'
    'Noé;Paris;lego\n'
    'Léa;Paris;vélo\n'
    'Zoé;Cormeilles-en-Parisis;luge\n'
    'Paris;Lyon;puzzle\n'
    '#Lucas;Paris;ballon\n'
    'Adam;Paris;livre\n'
    'Léa;Paris;peluche\n'
    'Inès;Le Mans;train électrique\n'
    'Hugo;Lyon;console\n'
)

FIRST_NAMES = ['Léa', 'Hugo', 'Inès', 'Noé', 'Chloé', 'Lucas', 'Jade', 'Louis', 'Zoé', 'Adam', 'Emma',
               'Gabriel', 'Lina', 'Raphaël', 'Manon', 'Éloïse', 'Arthur', 'Nina']
CITIES = ['Paris', 'Cormeilles-en-Parisis', 'Lyon', 'Lyons-la-Forêt', 'Le Mans', 'Nice', 'Saint-Étienne',
          'Lille', 'Bordeaux']
GIFTS = ['vélo', 'lego', 'poupée', 'train électrique', 'livre', 'console', 'puzzle', 'trottinette',
         'ballon', 'peluche', 'jeu de société', 'luge']


# ---------- the reference rules ----------

def letters(text):
    return [line.split(';') for line in text.split('\n') if line != '' and not line.startswith('#')]


def ref_count(text):
    return [str(len(letters(text)))]


def ref_top(text, n):
    counts = Counter(fields[2] for fields in letters(text))
    ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    return [f'{count} {gift}' for gift, count in ranked[:n]]


def ref_children(text, city):
    return sorted({fields[0] for fields in letters(text) if fields[1] == city})


# ---------- random files ----------

def random_file(rng, final_newline):
    n = rng.randint(15, 40)
    # At least 9 different gifts among at most 44 letters: two gifts always tie (1+2+…+9 = 45).
    gifts = rng.sample(GIFTS, 9) + [rng.choice(GIFTS) for _ in range(n - 9)]
    rows = [[rng.choice(FIRST_NAMES), rng.choice(CITIES), gift] for gift in gifts]
    # Forced: a child in Paris twice, and a child in a town whose name contains "Paris".
    twice = rng.choice(FIRST_NAMES)
    rows[0][:2] = [twice, 'Paris']
    rows[1][:2] = [twice, 'Paris']
    rows[2][1] = 'Cormeilles-en-Parisis'
    rng.shuffle(rows)
    lines = [';'.join(row) for row in rows]
    extras = ['# Lettres reçues le %d décembre' % rng.randint(1, 6), '',
              '#%s;Paris;%s' % (rng.choice(FIRST_NAMES), rng.choice(GIFTS)), '', '# à relire']
    for extra in extras:
        lines.insert(rng.randint(0, len(lines) - 1), extra)
    return '\n'.join(lines) + ('\n' if final_newline else '')


# ---------- running the participant's script ----------

class Ctx:
    def __init__(self, script, work, seed):
        self.script, self.work, self.seed = script, work, seed

    def write(self, name, text):
        (self.work / name).write_text(text, encoding='utf-8')
        return name

    def run(self, args, stdin=''):
        env = {'PATH': os.environ.get('PATH', '/usr/bin:/bin'), 'HOME': str(self.work), 'LC_ALL': 'C.UTF-8'}
        try:
            p = subprocess.run(['bash', str(self.script)] + args, cwd=self.work, env=env,
                               input=stdin.encode('utf-8'), capture_output=True, timeout=RUN_TIME_LIMIT_S)
        except subprocess.TimeoutExpired:
            raise AssertionError(f'{cmd(args)} a dépassé {RUN_TIME_LIMIT_S} s. '
                                 'Sans fichier, le script lit l\'entrée standard : attend-il une saisie ?') from None
        return p.returncode, p.stdout.decode('utf-8', 'replace'), p.stderr.decode('utf-8', 'replace')


def cmd(args, stdin_from=None):
    shown = ' '.join(f"'{a}'" if (' ' in a or a == '') else a for a in args)
    return f'`./lutin.sh {shown}`' + (f' < {stdin_from}' if stdin_from else '')


def short(text):
    text = text.strip()
    return text if len(text) <= 300 else text[:300] + '…'


def output_lines(out, top=False):
    lines = [line.rstrip() for line in out.split('\n')]
    while lines and lines[-1] == '':
        lines.pop()
    if top:
        lines = [re.sub(r'^\s*(\d+)\s+', r'\1 ', line) for line in lines]
    else:
        lines = [line.strip() for line in lines]
    return lines


def show(lines):
    return '\n'.join('    ' + line for line in lines) if lines else '    (rien)'


def expect(ctx, args, expected, stdin='', stdin_from=None, top=False, label=None):
    code, out, err = ctx.run(args, stdin)
    what = cmd(args, stdin_from) + (f' ({label})' if label else '')
    if code != 0:
        raise AssertionError(f'{what} a fini avec le code {code} au lieu de 0.'
                             + (f'\n  Sur stderr : {short(err)}' if err.strip() else ''))
    got = output_lines(out, top)
    if got != expected:
        raise AssertionError(f'{what} : la sortie n\'est pas la bonne.\n'
                             f'  Obtenu :\n{show(got)}\n  Attendu :\n{show(expected)}')


# ---------- tests ----------

def t_script(ctx):
    path = ctx.script
    problems = []
    first = path.read_bytes().split(b'\n', 1)[0]
    if not (first.startswith(b'#!') and b'bash' in first):
        problems.append('la première ligne doit être un shebang bash, comme `#!/usr/bin/env bash`')
    if not path.stat().st_mode & 0o111:
        problems.append('le fichier n\'est pas exécutable : `chmod +x lutin.sh` (Git garde ce droit)')
    if problems:
        raise AssertionError('lutin.sh : ' + ' ; '.join(problems) + '.')


def t_count(ctx):
    cases = [
        (BASE, 'lettres.txt', '4 lettres, 2 commentaires, 1 ligne vide'),
        ('# Rien reçu aujourd\'hui\n\n# Le facteur est en retard\n', 'vide.txt', 'que des commentaires'),
        ('', 'rien.txt', 'fichier vide'),
    ]
    for text, name, label in cases:
        ctx.write(name, text)
        expect(ctx, ['compter', name], ref_count(text), label=label)


def t_last_line(ctx):
    cases = [
        ('Léa;Paris;vélo\nHugo;Lyon;lego', 'sans-fin.txt'),
        ('Inès;Le Mans;train électrique', 'une-ligne.txt'),
    ]
    for text, name in cases:
        ctx.write(name, text)
        expect(ctx, ['compter', name], ref_count(text), label='pas de retour à la ligne final')


def t_top(ctx):
    name = ctx.write('top.txt', TOP)
    for n in (1, 2, 3, 10):
        expect(ctx, ['top', str(n), name], ref_top(TOP, n), top=True)


def t_children(ctx):
    name = ctx.write('enfants.txt', ENFANTS)
    for city in ('Paris', 'Le Mans', 'Lyon', 'Brest'):
        expect(ctx, ['enfants', city, name], ref_children(ENFANTS, city),
               label='aucun enfant : rien à afficher, code 0' if city == 'Brest' else None)


def t_stdin(ctx):
    expect(ctx, ['compter'], ref_count(BASE), stdin=BASE, stdin_from='lettres.txt')
    expect(ctx, ['top', '1'], ref_top(BASE, 1), stdin=BASE, stdin_from='lettres.txt', top=True)
    expect(ctx, ['enfants', 'Paris'], ref_children(BASE, 'Paris'), stdin=BASE, stdin_from='lettres.txt')


def t_spaces(ctx):
    name = ctx.write('mes lettres de Noël.txt', BASE)
    expect(ctx, ['compter', name], ref_count(BASE))
    expect(ctx, ['top', '1', name], ref_top(BASE, 1), top=True)
    expect(ctx, ['enfants', 'Paris', name], ref_children(BASE, 'Paris'))


def t_errors(ctx):
    name = ctx.write('lettres.txt', BASE)
    cases = [
        ([], 2, 'sans argument'),
        (['danser', name], 2, 'commande inconnue'),
        (['top'], 2, 'top sans nombre'),
        (['top', 'abc', name], 2, 'nombre invalide'),
        (['top', '0', name], 2, 'nombre invalide'),
        (['top', '-3', name], 2, 'nombre invalide'),
        (['enfants'], 2, 'enfants sans ville'),
        (['compter', 'introuvable.txt'], 1, 'fichier introuvable'),
        (['top', '2', 'introuvable.txt'], 1, 'fichier introuvable'),
        (['enfants', 'Paris', 'introuvable.txt'], 1, 'fichier introuvable'),
    ]
    for args, want, label in cases:
        code, out, err = ctx.run(args)
        what = f'{cmd(args)} ({label})'
        if code != want:
            raise AssertionError(f'{what} : code de sortie {code}, attendu {want}.')
        if out.strip():
            raise AssertionError(f'{what} : rien ne doit sortir sur stdout, il y a « {short(out)} ». '
                                 'Les messages d\'erreur vont sur stderr : `echo "…" >&2`.')
        if not err.strip():
            raise AssertionError(f'{what} : aucun message sur stderr. Dis ce qui ne va pas.')


def t_random(ctx):
    rng = random.Random(ctx.seed)
    for i in range(1, RANDOM_FILES + 1):
        text = random_file(rng, final_newline=(i != 2))
        name = ctx.write(f'aleatoire-{i}.txt', text)
        distinct = len({fields[2] for fields in letters(text)})
        try:
            expect(ctx, ['compter', name], ref_count(text))
            for n in (1, 3, distinct + 2):
                expect(ctx, ['top', str(n), name], ref_top(text, n), top=True)
            for city in ('Paris', 'Lyon', 'Le Mans', 'Saint-Étienne'):
                expect(ctx, ['enfants', city, name], ref_children(text, city))
        except AssertionError as err:
            raise AssertionError(
                f'fichier aléatoire n°{i} :\n{err}\n'
                f'  Le fichier :\n{show(text.split(chr(10)))}\n'
                f'  (graine {ctx.seed} : SEED={ctx.seed} ./scripts/check.sh 7 <ton-login> --native rejoue ces fichiers)'
            ) from None


SCRIPT_TEST = 'lutin.sh est un script bash exécutable'
TESTS = [
    ('compter : le nombre de lettres, sans les commentaires ni les lignes vides', t_count),
    ('compter : la dernière ligne compte, même sans retour à la ligne final', t_last_line),
    ('top : les N cadeaux les plus demandés, avec leur nombre', t_top),
    ('enfants : les prénoms d\'une ville, triés, sans doublon', t_children),
    ('sans fichier : lit l\'entrée standard', t_stdin),
    ('un nom de fichier avec des espaces', t_spaces),
    ('les erreurs : un message sur stderr et le bon code de sortie', t_errors),
    (f'{RANDOM_FILES} fichiers aléatoires, toutes les commandes', t_random),
]


def main():
    solution = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_lutin.py <solution-dir>', file=sys.stderr)
        return 2
    seed = int(os.environ.get('SEED') or int.from_bytes(os.urandom(4), 'big'))
    script = solution.resolve() / 'lutin.sh'
    work = Path(tempfile.mkdtemp(prefix='lutin-'))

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

    runnable = True
    if not script.is_file():
        runnable = False
        report(SCRIPT_TEST, AssertionError('fichier lutin.sh introuvable.'))
    else:
        syntax = subprocess.run(['bash', '-n', str(script)], capture_output=True)
        if syntax.returncode != 0:
            runnable = False
            report(SCRIPT_TEST, AssertionError(
                'bash refuse le script (erreur de syntaxe) :\n' + short(syntax.stderr.decode('utf-8', 'replace'))))
        else:
            try:
                t_script(Ctx(script, work, seed))
                report(SCRIPT_TEST, None)
            except AssertionError as err:
                report(SCRIPT_TEST, err)

    try:
        for name, fn in TESTS:
            if not runnable:
                skipped += 1
                print(f'﹣ {name} # SKIP lutin.sh ne peut pas être lancé')
                continue
            try:
                fn(Ctx(script, work, seed))
            except AssertionError as err:
                report(name, err)
            else:
                report(name, None)
    finally:
        shutil.rmtree(work, ignore_errors=True)

    print(f'ℹ tests {len(TESTS) + 1}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print(f'ℹ skipped {skipped}')
    return 1 if failed or skipped else 0


if __name__ == '__main__':
    sys.exit(main())
