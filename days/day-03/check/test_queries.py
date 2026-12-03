"""Day 3 tests: run each qN.sql against the sample database and against random databases.

The random databases change on every run and the expected results are computed in Python,
so copying the sample's results into a query can never pass. Each random database also forces
the edge cases the queries must handle: ties, days with no solve, players with no solve.
"""
import os
import random
import sqlite3
import sys
import time
from pathlib import Path

CHECK_DIR = Path(__file__).resolve().parent
SAMPLE_SQL = CHECK_DIR / 'advent.sql'
XP = {1: 100, 2: 150, 3: 200}
RANDOM_DBS = 3
QUERY_TIME_LIMIT_S = 5

SCHEMA = """
CREATE TABLE players (
  id        INTEGER PRIMARY KEY,
  login     TEXT NOT NULL UNIQUE,
  joined_at TEXT NOT NULL
);
CREATE TABLE days (
  day   INTEGER PRIMARY KEY,
  title TEXT NOT NULL,
  level INTEGER NOT NULL CHECK (level IN (1, 2, 3))
);
CREATE TABLE submissions (
  id        INTEGER PRIMARY KEY,
  player_id INTEGER NOT NULL REFERENCES players(id),
  day       INTEGER NOT NULL REFERENCES days(day),
  merged_at TEXT NOT NULL,
  UNIQUE (player_id, day)
);
"""

ADJECTIVES = ['brave', 'calm', 'eager', 'fast', 'happy', 'jolly', 'keen', 'lucky', 'merry', 'neat',
              'proud', 'quick', 'shy', 'tidy', 'witty', 'zen', 'bold', 'cozy', 'fuzzy', 'snowy']
NOUNS = ['elf', 'owl', 'fox', 'yak', 'cat', 'bee', 'cod', 'ram', 'emu', 'koi',
         'pug', 'eel', 'ant', 'bat', 'dog', 'hen', 'jay', 'gnu', 'ox', 'elk']
TITLES = ['Un serveur HTTP', 'Docker', 'SQL', 'Un parseur', 'Une CLI en Go', 'Des regex',
          'Un cache LRU', 'Rust', 'Un graphe', 'Du CSS', 'Une API REST', 'Des tests']


# ---------- random data ----------

def ts(day, seconds):
    seconds = max(0, min(seconds, 86399))
    return f'2026-12-{day:02d} {seconds // 3600:02d}:{seconds % 3600 // 60:02d}:{seconds % 60:02d}'


def generate(rng):
    n_days = rng.randint(4, 7)
    days = [(d, rng.choice(TITLES), rng.choice([1, 1, 2, 2, 3])) for d in range(1, n_days + 1)]
    days[0] = (1, days[0][1], 1)
    playable = list(range(1, n_days))          # the last day never gets a solve

    logins = set()
    n_players = rng.randint(9, 15)
    while len(logins) < n_players:
        logins.add(f'{rng.choice(ADJECTIVES)}-{rng.choice(NOUNS)}{rng.randint(1, 99)}')
    logins = sorted(logins)
    rng.shuffle(logins)
    ids = rng.sample(range(1, 200), len(logins))   # id order unrelated to login order
    players = [(pid, login, ts(1, rng.randint(0, 3600 * 6))) for pid, login in zip(ids, logins)]

    solved = {}
    # Two players tied at the top (same days), at least one player below them, two with nothing.
    top_a, top_b, low, *rest = players[:-2]
    solved[top_a[0]] = set(playable)
    solved[top_b[0]] = set(playable)
    solved[low[0]] = {rng.choice(playable)}
    for p in rest:
        k = rng.randint(1, len(playable) - 1)
        solved[p[0]] = set(rng.sample(playable, k)) | {1}

    subs = []
    for pid, days_done in solved.items():
        for d in days_done:
            subs.append((pid, d, ts(d, rng.randint(6 * 3600, 23 * 3600))))

    # Same merged_at for the first two solvers of day 1: the order must come from the login.
    by_login = {pid: login for pid, login, _ in players}
    day1 = sorted((s for s in subs if s[1] == 1), key=lambda s: by_login[s[0]])
    first_time = ts(1, 5 * 3600 + rng.randint(0, 59))
    tied = {day1[0][0], day1[1][0]}
    subs = [(pid, d, first_time if d == 1 and pid in tied else t) for pid, d, t in subs]

    # Insert the tied rows in reverse login order, the rest shuffled:
    # a query that forgets the tie-break gets the insertion order, which is wrong.
    tied_rows = sorted((s for s in subs if s[1] == 1 and s[0] in tied), key=lambda s: by_login[s[0]], reverse=True)
    others = [s for s in subs if not (s[1] == 1 and s[0] in tied)]
    rng.shuffle(others)
    subs = tied_rows + others
    return players, days, subs


def build_db(players, days, subs):
    conn = sqlite3.connect(':memory:')
    conn.executescript(SCHEMA)
    conn.executemany('INSERT INTO players VALUES (?, ?, ?)', players)
    conn.executemany('INSERT INTO days VALUES (?, ?, ?)', days)
    conn.executemany('INSERT INTO submissions (player_id, day, merged_at) VALUES (?, ?, ?)', subs)
    conn.commit()
    return conn


def sample_db():
    conn = sqlite3.connect(':memory:')
    conn.executescript(SAMPLE_SQL.read_text(encoding='utf-8'))
    return conn


# ---------- expected results, computed in Python from the raw tables ----------

def expected(conn, n):
    players = {pid: login for pid, login in conn.execute('SELECT id, login FROM players')}
    days = {d: (title, level) for d, title, level in conn.execute('SELECT day, title, level FROM days')}
    subs = [(players[pid], d, t) for pid, d, t in conn.execute('SELECT player_id, day, merged_at FROM submissions')]

    if n == 1:
        return ['login', 'merged_at'], sorted(((l, t) for l, d, t in subs if d == 1), key=lambda r: (r[1], r[0]))
    if n == 2:
        return ['day', 'title', 'solves'], [(d, days[d][0], sum(1 for s in subs if s[1] == d)) for d in sorted(days)]
    xp = {login: 0 for login in players.values()}
    solves = {login: 0 for login in players.values()}
    for l, d, _ in subs:
        xp[l] += XP[days[d][1]]
        solves[l] += 1
    if n == 3:
        return ['login', 'xp'], sorted(xp.items(), key=lambda r: (-r[1], r[0]))
    if n == 4:
        rows = []
        for d in sorted(days):
            firsts = sorted(((t, l) for l, dd, t in subs if dd == d))
            if firsts:
                rows.append((d, firsts[0][1], firsts[0][0]))
        return ['day', 'login', 'merged_at'], rows
    if n == 5:
        board = sorted(((l, xp[l], solves[l]) for l in xp if solves[l] > 0), key=lambda r: (-r[1], r[0]))
        rows = []
        for i, (l, x, s) in enumerate(board):
            rank = rows[-1][0] if rows and rows[-1][2] == x else i + 1
            rows.append((rank, l, x, s))
        return ['rank', 'login', 'xp', 'solves'], rows
    raise ValueError(n)


# ---------- running a participant's query ----------

class QueryError(Exception):
    pass


def run_query(conn, sql):
    conn.execute('PRAGMA query_only = ON')
    deadline = time.monotonic() + QUERY_TIME_LIMIT_S
    conn.set_progress_handler(lambda: 1 if time.monotonic() > deadline else 0, 10_000)
    try:
        cur = conn.execute(sql)
        rows = cur.fetchall()
    except sqlite3.ProgrammingError as err:
        if 'one statement' in str(err):
            raise QueryError('le fichier doit contenir une seule requête SELECT') from None
        raise QueryError(str(err)) from None
    except sqlite3.OperationalError as err:
        if 'interrupted' in str(err):
            raise QueryError(f'la requête a dépassé {QUERY_TIME_LIMIT_S} s') from None
        if 'readonly' in str(err) or 'read-only' in str(err) or 'query_only' in str(err):
            raise QueryError('la requête essaie de modifier la base : un SELECT suffit') from None
        raise QueryError(f'erreur SQL : {err}') from None
    finally:
        conn.set_progress_handler(None, 0)
    if cur.description is None:
        raise QueryError('la requête ne renvoie aucune colonne : il faut un SELECT')
    return [c[0] for c in cur.description], rows


def norm(value):
    if isinstance(value, float) and value.is_integer():
        return int(value)
    return value


def fmt(row):
    return '(' + ', '.join(repr(v) for v in row) + ')'


def compare(cols, rows, exp_cols, exp_rows, where):
    if [c.lower() for c in cols] != exp_cols:
        raise AssertionError(f'{where} : colonnes {cols}, attendues {exp_cols} (utilise AS pour les nommer).')
    rows = [tuple(norm(v) for v in r) for r in rows]
    for i, (got, exp) in enumerate(zip(rows, exp_rows)):
        if got != exp:
            raise AssertionError(f'{where} : ligne {i + 1} = {fmt(got)}, attendu {fmt(exp)}.')
    if len(rows) != len(exp_rows):
        what = 'en trop' if len(rows) > len(exp_rows) else 'manquantes'
        extra = rows[len(exp_rows)] if len(rows) > len(exp_rows) else exp_rows[len(rows)]
        raise AssertionError(
            f'{where} : {len(rows)} ligne(s), {len(exp_rows)} attendue(s). '
            f'Lignes {what}, la première : {fmt(extra)}.')


TESTS = [
    (1, "q1 — les joueurs du jour 1, par ordre d'arrivée"),
    (2, 'q2 — le nombre de validations par jour, jours à zéro compris'),
    (3, "q3 — l'XP totale de chaque joueur, joueurs à zéro compris"),
    (4, 'q4 — le First Blood de chaque jour'),
    (5, 'q5 — le classement avec le rang, ex aequo compris'),
]


def main():
    solution = Path(sys.argv[1]) if len(sys.argv) > 1 else None
    if solution is None or not solution.is_dir():
        print('Usage: test_queries.py <solution-dir>', file=sys.stderr)
        return 2

    # SEED=<graine> rejoue exactement les mêmes bases aléatoires qu'un run précédent.
    seed = int(os.environ.get('SEED') or int.from_bytes(os.urandom(4), 'big'))
    rng = random.Random(seed)
    datasets = [('base d\'exemple', sample_db)]
    for i in range(1, RANDOM_DBS + 1):
        data = generate(rng)
        datasets.append((f'base aléatoire n°{i} (graine {seed})', lambda data=data: build_db(*data)))

    passed = failed = 0
    for n, name in TESTS:
        path = solution / f'q{n}.sql'
        try:
            if not path.is_file():
                raise AssertionError(f'fichier q{n}.sql introuvable.')
            sql = path.read_text(encoding='utf-8').strip()
            if not sql:
                raise AssertionError(f'q{n}.sql est vide.')
            for label, make in datasets:
                conn = make()
                try:
                    exp_cols, exp_rows = expected(conn, n)
                    try:
                        cols, rows = run_query(conn, sql)
                    except QueryError as err:
                        raise AssertionError(f'{label} : {err}.') from None
                    compare(cols, rows, exp_cols, exp_rows, label)
                finally:
                    conn.close()
        except AssertionError as err:
            failed += 1
            print(f'✖ {name}')
            print(f'  {err}')
        else:
            passed += 1
            print(f'✔ {name}')

    print(f'ℹ tests {len(TESTS)}')
    print(f'ℹ pass {passed}')
    print(f'ℹ fail {failed}')
    print('ℹ skipped 0')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
