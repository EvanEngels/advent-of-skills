"""Day 12 tests: build git repositories in which one commit broke the toy, run the participant's
trouve.sh on them, and check the commit it names, the state it leaves and how many tests it ran.

Repositories are written with `git fast-import`: fast, and every commit is fully described here.
"""
import os
import random
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

GOOD = 'echo $(( $1 + $2 ))'
BAD = ['echo $(( $1 * $2 ))', 'echo $(( $1 + $2 + 1 ))', 'echo $(( $1 - $2 ))', 'echo "$1$2"']
VERIFIER = """#!/bin/sh
# Le test des lutins, à lancer à la racine du dépôt :
#   code 0 = le jouet marche, 1 = il est cassé, 125 = impossible à tester (le jouet ne se lance même pas).
if [ -n "${COMPTEUR_VERIF:-}" ]; then echo . >> "$COMPTEUR_VERIF"; fi
sh -n jouet.sh 2>/dev/null || exit 125
[ "$(sh jouet.sh 2 3 2>/dev/null)" = "5" ] || exit 1
exit 0
"""
MESSAGES = [
    'Ajoute le papier doré', 'Range les rubans par couleur', 'Corrige une faute dans le journal',
    'Accélère la machine à emballer', 'Note la commande de Tromsø', 'Nettoie les commentaires',
    'Simplifie le calcul des rubans', 'Met à jour le journal', 'Ajoute les paquets ronds',
    'Renomme une variable', 'Prépare la tournée du 24', 'Vérifie les nœuds', 'Huile les engrenages',
    'Ajoute un commentaire', 'Compte les rouleaux de scotch', 'Réorganise l\'atelier',
]
BROKEN_MESSAGES = ['WIP', 'WIP : je finis demain', 'Début de la nouvelle option (pas fini)']
WORK = Path(tempfile.mkdtemp(prefix='day12-'))
COUNTER = 0


# ---------- repositories ----------

class Repo:
    def __init__(self, parents, bon, culprit, skips, rng, bon_ref='tag'):
        self.parents = parents
        self.bon = bon
        self.culprit = culprit
        self.skips = set(skips)
        self.bad = []
        for i, ps in enumerate(parents):
            self.bad.append(i == culprit or any(self.bad[p] for p in ps))
        assert self.bad[-1] and not self.bad[bon]
        assert culprit not in self.skips and bon not in self.skips and len(parents) - 1 not in self.skips
        assert not any(p in self.skips for p in parents[culprit]), 'ambiguous: a parent of the culprit is untestable'
        self.bad_line = rng.choice(BAD)
        self.messages = [rng.choice(BROKEN_MESSAGES) if i in self.skips else rng.choice(MESSAGES) for i in range(len(parents))]
        global COUNTER
        COUNTER += 1
        self.path = WORK / f'depot-{COUNTER}'
        self._write()
        self.bon_ref = {'tag': 'v1.0', 'hash': self.sha[bon], 'short': self.sha[bon][:7]}[bon_ref]

    def jouet(self, i):
        lines = ['#!/bin/sh', '# La machine à emballer : combien de rubans pour deux piles de paquets ?', f'# Révision {i}']
        if i in self.skips:
            lines.append('if [ "$1" -gt 0 ]; then   # Lutin Distrait n\'a pas fini sa ligne')
        lines.append(self.bad_line if self.bad[i] else GOOD)
        return '\n'.join(lines) + '\n'

    def _write(self):
        git('init', '-q', '-b', 'main', str(self.path))
        out = bytearray()

        def data(text):
            raw = text.encode()
            out.extend(f'data {len(raw)}\n'.encode() + raw + b'\n')

        for i, ps in enumerate(self.parents):
            out.extend(f'commit refs/heads/main\nmark :{i + 1}\n'.encode())
            stamp = 1764500000 + i * 2400
            out.extend(f'author Lutin <lutin@pole-nord.example> {stamp} +0100\n'.encode())
            out.extend(f'committer Lutin <lutin@pole-nord.example> {stamp} +0100\n'.encode())
            data(self.messages[i])
            if ps:
                out.extend(f'from :{ps[0] + 1}\n'.encode())
                for p in ps[1:]:
                    out.extend(f'merge :{p + 1}\n'.encode())
            for name, mode, content in (('verifier.sh', '100755', VERIFIER), ('jouet.sh', '100644', self.jouet(i)),
                                        ('journal.txt', '100644', f'Dernier passage : {self.messages[i]} (révision {i})\n')):
                out.extend(f'M {mode} inline {name}\n'.encode())
                data(content)
            out.extend(b'\n')
        out.extend(f'reset refs/tags/v1.0\nfrom :{self.bon + 1}\n\n'.encode())
        marks = self.path / '.git' / 'marks'
        git('fast-import', '--quiet', f'--export-marks={marks}', cwd=self.path, stdin=bytes(out))
        self.sha = [None] * len(self.parents)
        for line in marks.read_text().split('\n'):
            if line:
                mark, sha = line.split()
                self.sha[int(mark[1:]) - 1] = sha
        marks.unlink()
        git('reset', '-q', '--hard', 'main', cwd=self.path)

    def describe(self):
        side = '' if self.culprit in first_parent_chain(self.parents) else ', sur une branche fusionnée ensuite'
        return (f'Le dépôt : {len(self.parents)} commits, {sum(len(p) > 1 for p in self.parents)} merges, '
                f'{len(self.skips)} commits impossibles à tester (code 125).\n'
                f'Le fautif attendu : {self.sha[self.culprit]} « {self.messages[self.culprit]} »{side}.')


def git(*args, cwd=None, stdin=None):
    r = subprocess.run(['git', *args], cwd=cwd, input=stdin, capture_output=True, env=git_env())
    if r.returncode:
        raise RuntimeError(f'git {" ".join(args)} : {r.stderr.decode(errors="replace")}')
    return r.stdout.decode().strip()


def git_env(**extra):
    env = {k: v for k, v in os.environ.items() if not k.startswith('GIT_')}
    env.update(GIT_CONFIG_NOSYSTEM='1', GIT_CONFIG_GLOBAL=os.devnull, GIT_TERMINAL_PROMPT='0', HOME=str(WORK), **extra)
    return env


def first_parent_chain(parents):
    chain, i = set(), len(parents) - 1
    while True:
        chain.add(i)
        if not parents[i]:
            return chain
        i = parents[i][0]


def history(rng, before, after, merges=False):
    """Parents of each commit, in creation order. The commit at index `before` is the good one."""
    parents = []

    def add(ps):
        parents.append(ps)
        return len(parents) - 1

    tip = add([])
    for _ in range(before):
        tip = add([tip])
    bon, branches = tip, []
    while len(parents) - bon - 1 < after:
        r = rng.random()
        if merges and r < 0.12 and len(branches) < 2:
            branches.append(add([tip]))
        elif branches and r < 0.45:
            k = rng.randrange(len(branches))
            branches[k] = add([branches[k]])
        elif branches and r < 0.56:
            tip = add([tip, branches.pop(rng.randrange(len(branches)))])
        else:
            tip = add([tip])
    while branches:
        tip = add([tip, branches.pop()])
    add([tip])
    return parents, bon


def descendants_of(parents, bon):
    seen = {bon}
    for i, ps in enumerate(parents):
        if any(p in seen for p in ps):
            seen.add(i)
    seen.discard(bon)
    return seen


def random_repo(rng, after, merges, skip_rate, side_culprit=False):
    parents, bon = history(rng, rng.randint(1, 4), after, merges)
    candidates = sorted(i for i in descendants_of(parents, bon) if len(parents[i]) == 1 and i != len(parents) - 1)
    side = [i for i in candidates if i not in first_parent_chain(parents)]
    culprit = rng.choice(side if side_culprit and side else candidates)
    skips = {i for i in descendants_of(parents, bon)
             if rng.random() < skip_rate and i not in (culprit, len(parents) - 1) and i not in parents[culprit]}
    return Repo(parents, bon, culprit, skips, rng, rng.choice(['tag', 'hash', 'short']))


# ---------- running trouve.sh ----------

class Run:
    def __init__(self, solution, *args):
        script = solution / 'trouve.sh'
        if not script.is_file():
            raise AssertionError(f'fichier trouve.sh introuvable dans {solution}.')
        fd, counter = tempfile.mkstemp(dir=WORK)
        os.close(fd)
        cwd = Path(tempfile.mkdtemp(dir=WORK))
        try:
            r = subprocess.run(['bash', str(script.resolve()), *args], cwd=cwd, capture_output=True, text=True,
                               timeout=60, env=git_env(COMPTEUR_VERIF=counter))
        except subprocess.TimeoutExpired:
            raise AssertionError(f'trouve.sh {" ".join(args)} tourne encore après 60 s.') from None
        self.code, self.out, self.err = r.returncode, r.stdout, r.stderr
        self.verifications = Path(counter).read_text().count('.')

    def show(self):
        lines = [f'Code de sortie : {self.code}']
        lines.append('Sortie standard : ' + (repr(self.out[:400]) if self.out else '(vide)'))
        if self.err.strip():
            lines.append('Erreurs (fin) :\n    ' + '\n    '.join(self.err.strip().split('\n')[-6:]))
        return '\n'.join(lines)


def expect_culprit(solution, repo):
    run = Run(solution, str(repo.path), repo.bon_ref)
    expected = repo.sha[repo.culprit]
    if run.code != 0 or run.out.split('\n') not in ([expected], [expected, '']):
        found = run.out.strip()
        if found in repo.sha:
            why = f'ton script a désigné {found}, mais c\'est {expected}.'
        elif expected in run.out:
            why = 'le bon hash est là, mais la sortie doit être ce hash complet seul sur sa ligne (et le code 0).'
        else:
            why = f'il fallait afficher {expected} (le hash complet), avec le code 0.'
        raise AssertionError(f'trouve.sh {repo.path.name} {repo.bon_ref} : {why}\n{repo.describe()}\n{run.show()}')
    return run


# ---------- tests ----------

def t_small(solution):
    rng = random.Random(1201)
    parents, bon = history(rng, 3, 20)
    expect_culprit(solution, Repo(parents, bon, bon + 13, (), rng, 'tag'))


def t_clean(solution):
    rng = random.Random(1202)
    parents, bon = history(rng, 2, 30)
    repo = Repo(parents, bon, bon + 9, (), rng, 'hash')
    head = git('rev-parse', 'HEAD', cwd=repo.path)
    Run(solution, str(repo.path), repo.bon_ref)
    problems = []
    if (repo.path / '.git' / 'BISECT_START').exists() or git('for-each-ref', 'refs/bisect', cwd=repo.path):
        problems.append('git bisect est encore en cours dans le dépôt')
    branch = subprocess.run(['git', 'symbolic-ref', '-q', 'HEAD'], cwd=repo.path, capture_output=True, text=True,
                            env=git_env()).stdout.strip()
    if branch != 'refs/heads/main':
        problems.append(f'le dépôt n\'est plus sur la branche main (HEAD : {branch or "détachée"})')
    elif git('rev-parse', 'HEAD', cwd=repo.path) != head:
        problems.append('la branche main ne pointe plus sur le même commit')
    status = git('status', '--porcelain', cwd=repo.path)
    if status:
        problems.append('des fichiers ont changé :\n    ' + status.replace('\n', '\n    '))
    if problems:
        raise AssertionError('Après trouve.sh, le dépôt doit être exactement comme avant :\n' +
                             '\n'.join(f'- {p}' for p in problems))


def t_edges(solution):
    rng = random.Random(1203)
    parents, bon = history(rng, 3, 25)
    expect_culprit(solution, Repo(parents, bon, bon + 1, (), rng, 'short'))
    parents, bon = history(rng, 3, 25)
    expect_culprit(solution, Repo(parents, bon, len(parents) - 1, (), rng, 'hash'))


def t_skip(solution):
    rng = random.Random(1204)
    for culprit in (32, 8):
        parents, bon = history(rng, 2, 40)
        expect_culprit(solution, Repo(parents, bon, bon + culprit, range(bon + 17, bon + 24), rng, 'tag'))


def t_merges(solution):
    rng = random.Random(1205)
    for side in (True, False):
        while True:
            parents, bon = history(rng, 2, 50, merges=True)
            fp = first_parent_chain(parents)
            pool = [i for i in descendants_of(parents, bon) if len(parents[i]) == 1 and i != len(parents) - 1
                    and (i not in fp) == side and i > bon + 10]
            if pool and sum(len(p) > 1 for p in parents) >= 3:
                break
        expect_culprit(solution, Repo(parents, bon, rng.choice(pool), (), rng, 'tag'))


def t_big(solution):
    rng = random.Random(1206)
    parents, bon = history(rng, 3, 200)
    repo = Repo(parents, bon, bon + 157, (), rng, 'tag')
    run = expect_culprit(solution, repo)
    if run.verifications > 12:
        raise AssertionError(f'Le bon commit, mais ./verifier.sh a été lancé {run.verifications} fois pour 200 commits.\n'
                             'Avec une recherche par dichotomie, 8 suffisent : chaque test coupe le reste en deux.')
    if run.verifications == 0:
        raise AssertionError('./verifier.sh n\'a jamais été lancé : c\'est lui qui dit si le jouet marche.')


def t_random(solution):
    seed = int(os.environ.get('SEED') or random.randrange(1, 10**6))
    rng = random.Random(seed)
    try:
        for i in range(12):
            if i in (1, 7):
                # A run of untestable commits right where bisect looks first, before or after the culprit.
                after = rng.randint(30, 120)
                parents, bon = history(rng, rng.randint(1, 4), after)
                lo, hi = bon + after * 2 // 5, bon + after * 3 // 5
                culprit = rng.randint(bon + 1, bon + after // 4) if i == 1 else rng.randint(bon + after * 3 // 4, bon + after - 1)
                repo = Repo(parents, bon, culprit, range(lo, hi + 1), rng, rng.choice(['tag', 'hash', 'short']))
            else:
                repo = random_repo(rng, rng.randint(15, 120), merges=i % 2 == 0, skip_rate=0 if i % 3 == 0 else 0.12,
                                   side_culprit=i % 4 == 0)
            expect_culprit(solution, repo)
    except AssertionError as err:
        raise AssertionError(f'{err}\nPour rejouer ces dépôts : SEED={seed} ./scripts/check.sh 12 <ton-login> --native') from None


def t_usage(solution):
    rng = random.Random(1208)
    parents, bon = history(rng, 1, 5)
    repo = Repo(parents, bon, bon + 2, (), rng, 'tag')
    for args in ([], [str(repo.path)]):
        run = Run(solution, *args)
        shown = 'trouve.sh ' + ' '.join(a if a != str(repo.path) else '<dépôt>' for a in args)
        if run.code != 2 or not run.err.strip() or run.out.strip():
            raise AssertionError(f'{shown.strip()} : il faut un message d\'usage sur stderr, rien sur stdout, et le code 2.\n'
                                 f'{run.show()}')


TESTS = [
    ('un petit dépôt de 20 commits : le hash du fautif, seul sur sa ligne', t_small),
    ('le dépôt est rendu tel quel : bisect terminé, même branche, même commit', t_clean),
    ('le fautif juste après le bon commit, ou tout au bout', t_edges),
    ('des commits impossibles à tester (code 125)', t_skip),
    ('un historique avec des branches et des merges', t_merges),
    ('200 commits, en 12 vérifications au plus', t_big),
    ('12 dépôts aléatoires', t_random),
    ('sans les bons arguments : un message sur stderr et le code 2', t_usage),
]


def main():
    solution = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_bisect.py <solution-dir>', file=sys.stderr)
        return 2
    passed = failed = 0
    try:
        for name, fn in TESTS:
            try:
                fn(solution)
            except AssertionError as err:
                failed += 1
                print(f'✖ {name}')
                for line in str(err).split('\n'):
                    print(f'  {line}')
            else:
                passed += 1
                print(f'✔ {name}')
    finally:
        shutil.rmtree(WORK, ignore_errors=True)
    print(f'ℹ tests {len(TESTS)}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print('ℹ skipped 0')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
