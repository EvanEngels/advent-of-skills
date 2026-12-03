-- Base d'exemple du jour 3. Charge-la avec :  sqlite3 advent.db < advent.sql
-- Les tests utilisent aussi d'autres bases, générées au hasard à chaque lancement.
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

INSERT INTO players (id, login, joined_at) VALUES
  (30, 'zen-ox57', '2026-12-01 04:40:08'),
  (67, 'bold-fox93', '2026-12-01 00:56:01'),
  (102, 'eager-yak37', '2026-12-01 00:26:41'),
  (108, 'fuzzy-gnu94', '2026-12-01 05:39:51'),
  (109, 'proud-fox72', '2026-12-01 04:42:53'),
  (123, 'zen-pug27', '2026-12-01 04:16:42'),
  (126, 'fast-dog2', '2026-12-01 01:10:27'),
  (130, 'cozy-koi37', '2026-12-01 00:13:51'),
  (135, 'lucky-elf79', '2026-12-01 04:45:44'),
  (145, 'witty-cat83', '2026-12-01 03:54:30'),
  (154, 'quick-ant96', '2026-12-01 02:02:37'),
  (193, 'shy-emu45', '2026-12-01 05:14:18');

INSERT INTO days (day, title, level) VALUES
  (1, 'Des regex', 1),
  (2, 'Un graphe', 1),
  (3, 'Un parseur', 3),
  (4, 'Du CSS', 3);

INSERT INTO submissions (player_id, day, merged_at) VALUES
  (130, 1, '2026-12-01 05:00:58'),
  (67, 1, '2026-12-01 05:00:58'),
  (135, 2, '2026-12-02 20:42:30'),
  (108, 1, '2026-12-01 18:05:09'),
  (126, 3, '2026-12-03 14:29:42'),
  (30, 1, '2026-12-01 17:56:08'),
  (102, 3, '2026-12-03 21:02:24'),
  (109, 3, '2026-12-03 15:31:08'),
  (67, 2, '2026-12-02 16:09:18'),
  (193, 1, '2026-12-01 14:54:41'),
  (30, 3, '2026-12-03 16:52:22'),
  (193, 3, '2026-12-03 12:33:08'),
  (109, 2, '2026-12-02 20:37:41'),
  (154, 1, '2026-12-01 22:46:32'),
  (126, 2, '2026-12-02 14:50:22'),
  (102, 2, '2026-12-02 19:57:26'),
  (126, 1, '2026-12-01 18:36:33'),
  (135, 1, '2026-12-01 15:03:01'),
  (109, 1, '2026-12-01 14:20:30'),
  (102, 1, '2026-12-01 15:18:26'),
  (154, 3, '2026-12-03 10:44:06'),
  (154, 2, '2026-12-02 09:38:16'),
  (30, 2, '2026-12-02 22:03:25');
