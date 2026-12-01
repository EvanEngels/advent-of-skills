#!/usr/bin/env node
// Regenerates the calendar and the leaderboard in README.md, and the dashboard data in site/data.json,
// from days/ and solutions/. Only reads folder names, day.json files and git history:
// it never runs participant code.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const REPO_URL = 'https://github.com/EvanEngels/advent-of-skills';
const YEAR = 2026;
const TOTAL_DAYS = 24;
const XP_BY_LEVEL = { 1: 100, 2: 150, 3: 200 };
const FIRST_BLOOD_XP = 50;
// Highest first.
const RANKS = [
  { min: 2500, icon: '🧙', name: 'Wizard' },
  { min: 1500, icon: '🚀', name: 'Senior' },
  { min: 800, icon: '🛠️', name: 'Confirmé' },
  { min: 300, icon: '🧑‍💻', name: 'Junior' },
  { min: 0, icon: '🌱', name: 'Newbie' },
];
// Display order. `short` is the compact form used in the README table.
const BADGES = [
  { id: 'firststep', icon: '🐣', short: '🐣', name: 'Premier pas', desc: 'Une première quête réussie' },
  { id: 'firstblood', icon: '🥇', short: '🥇', name: 'First Blood', desc: 'Première solution mergée d’un jour' },
  { id: 'earlybird', icon: '⏰', short: '⏰', name: 'Lève-tôt', desc: 'Une quête réussie le jour de sa sortie' },
  { id: 'streak3', icon: '🔥', short: '🔥3', name: 'Série de 3', desc: '3 quêtes d’affilée, chacune réussie le jour de sa sortie' },
  { id: 'streak5', icon: '🔥', short: '🔥5', name: 'Série de 5', desc: '5 quêtes d’affilée, chacune réussie le jour de sa sortie' },
  { id: 'streak10', icon: '🔥', short: '🔥10', name: 'Série de 10', desc: '10 quêtes d’affilée, chacune réussie le jour de sa sortie' },
  { id: 'hardcore', icon: '💪', short: '💪', name: 'Costaud', desc: 'Une quête de difficulté ★★★ réussie' },
  { id: 'catchup', icon: '🏁', short: '🏁', name: 'Rattrapage', desc: 'Une quête réussie après le jour de sa sortie' },
  { id: 'polyglot', icon: '🌍', short: '🌍', name: 'Polyglotte', desc: '5 technos différentes réussies' },
  { id: 'allrounder', icon: '🎯', short: '🎯', name: 'Touche-à-tout', desc: '10 technos différentes réussies' },
  { id: 'week1', icon: '🗓️', short: '🗓️1', name: 'Semaine 1', desc: 'Jours 1 à 7 réussis' },
  { id: 'week2', icon: '🗓️', short: '🗓️2', name: 'Semaine 2', desc: 'Jours 8 à 14 réussis' },
  { id: 'week3', icon: '🗓️', short: '🗓️3', name: 'Semaine 3', desc: 'Jours 15 à 21 réussis' },
  { id: 'complete', icon: '🎄', short: '🎄', name: 'Calendrier complet', desc: 'Les 24 jours réussis' },
];
const WEEKS = [['week1', 1, 7], ['week2', 8, 14], ['week3', 15, 21]];
const LOGIN_RE = /^[A-Za-z0-9-]{1,39}$/;
const DAY_DIR_RE = /^day-(\d{2})$/;
const parisDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' });
// Calendar day in Paris for a commit time: the release day of day N is `${YEAR}-12-N`.
const releaseDate = (n) => `${YEAR}-12-${String(n).padStart(2, '0')}`;
const mergeDate = (unix) => (Number.isFinite(unix) ? parisDate.format(new Date(unix * 1000)) : null);

const pad = (n) => String(n).padStart(2, '0');
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

function loadDays() {
  const days = new Map();
  const dir = join(ROOT, 'days');
  for (const name of readdirSync(dir)) {
    const m = DAY_DIR_RE.exec(name);
    if (!m) continue;
    const meta = JSON.parse(readFileSync(join(dir, name, 'day.json'), 'utf8'));
    const level = Number(meta.level);
    if (!XP_BY_LEVEL[level]) throw new Error(`${name}/day.json: level must be 1, 2 or 3`);
    days.set(Number(m[1]), {
      day: Number(m[1]),
      title: String(meta.title),
      tech: String(meta.tech),
      level,
      xp: XP_BY_LEVEL[level],
      solvers: [],
    });
  }
  return days;
}

// Unix time of the commit that first added a solution folder (the merge, with squash merges).
function addedAt(relPath) {
  try {
    const out = execFileSync(
      'git',
      ['log', '--diff-filter=A', '--format=%ct', '--reverse', '--', relPath],
      { cwd: ROOT, encoding: 'utf8' },
    ).trim();
    const first = out.split('\n')[0];
    return first ? Number(first) : Number.POSITIVE_INFINITY;
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}

function loadPlayers(days) {
  const players = new Map();
  const solutionsDir = join(ROOT, 'solutions');
  if (!isDir(solutionsDir)) return players;

  for (const dayName of readdirSync(solutionsDir)) {
    const m = DAY_DIR_RE.exec(dayName);
    if (!m) continue;
    const day = days.get(Number(m[1]));
    if (!day) continue;

    const entries = readdirSync(join(solutionsDir, dayName))
      .filter((login) => LOGIN_RE.test(login) && isDir(join(solutionsDir, dayName, login)))
      .map((login) => ({ login, at: addedAt(`solutions/${dayName}/${login}`) }))
      .sort((a, b) => a.at - b.at || a.login.localeCompare(b.login));

    day.solvers = entries.map((e) => e.login);
    entries.forEach(({ login }, i) => {
      const key = login.toLowerCase();
      if (!players.has(key)) {
        players.set(key, { login, days: new Set(), techs: new Set(), mergedOn: new Map(), firstBloods: 0, xp: 0 });
      }
      const p = players.get(key);
      p.days.add(day.day);
      p.mergedOn.set(day.day, mergeDate(entries[i].at));
      p.techs.add(day.tech);
      p.xp += day.xp;
      if (i === 0 && Number.isFinite(entries[0].at)) {
        p.firstBloods += 1;
        p.xp += FIRST_BLOOD_XP;
      }
    });
  }

  for (const p of players.values()) {
    const onTime = (n) => p.mergedOn.get(n) === releaseDate(n);
    const late = (n) => {
      const d = p.mergedOn.get(n);
      return d !== null && d !== undefined && d > releaseDate(n);
    };
    // Longest run of consecutive days, each merged on its own release day.
    let streak = 0;
    let run = 0;
    for (let n = 1; n <= TOTAL_DAYS; n++) {
      run = p.days.has(n) && onTime(n) ? run + 1 : 0;
      streak = Math.max(streak, run);
    }
    const techCount = new Set([...p.techs].map((t) => t.toLowerCase())).size;
    const solved = [...p.days];
    const earned = new Set();
    if (p.days.size > 0) earned.add('firststep');
    if (p.firstBloods > 0) earned.add('firstblood');
    if (solved.some(onTime)) earned.add('earlybird');
    if (streak >= 3) earned.add('streak3');
    if (streak >= 5) earned.add('streak5');
    if (streak >= 10) earned.add('streak10');
    if (solved.some((n) => days.get(n)?.level === 3)) earned.add('hardcore');
    if (solved.some(late)) earned.add('catchup');
    if (techCount >= 5) earned.add('polyglot');
    if (techCount >= 10) earned.add('allrounder');
    for (const [id, from, to] of WEEKS) {
      let all = true;
      for (let d = from; d <= to; d++) if (!p.days.has(d)) all = false;
      if (all) earned.add(id);
    }
    if (p.days.size === TOTAL_DAYS) earned.add('complete');
    p.streak = streak;
    p.badges = BADGES.map((b) => b.id).filter((id) => earned.has(id));
    p.rank = RANKS.find((r) => p.xp >= r.min);
    p.next = [...RANKS].reverse().find((r) => r.min > p.xp) ?? null;
  }
  return players;
}

const sortedPlayers = (players) =>
  [...players.values()].sort(
    (a, b) => b.xp - a.xp || b.days.size - a.days.size || a.login.localeCompare(b.login),
  );

// ---------- README ----------

function renderCalendar(days) {
  const cells = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    const day = days.get(d);
    cells.push(
      day
        ? `[**${pad(d)}**<br>${day.tech}<br>${'⭐'.repeat(day.level)}](days/day-${pad(d)})`
        : `🔒<br>**${pad(d)}**`,
    );
  }
  const rows = ['| | | | | | |', '|:-:|:-:|:-:|:-:|:-:|:-:|'];
  for (let i = 0; i < cells.length; i += 6) rows.push(`| ${cells.slice(i, i + 6).join(' | ')} |`);
  return rows.join('\n');
}

function renderLeaderboard(players) {
  const list = sortedPlayers(players);
  if (list.length === 0) return '_Personne pour l’instant. Sois le premier à ouvrir une PR !_';
  const medals = ['🥇', '🥈', '🥉'];
  const short = Object.fromEntries(BADGES.map((b) => [b.id, b.short]));
  const rows = ['| # | Joueur | XP | Jours | Rang | Badges |', '|:-:|---|--:|:-:|---|---|'];
  list.forEach((p, i) => {
    // Only the best streak badge, to keep the row short.
    const badges = p.badges
      .filter((id) => !(id === 'streak3' && p.badges.includes('streak5')) && !(id === 'streak5' && p.badges.includes('streak10')))
      .map((id) => (id === 'firstblood' && p.firstBloods > 1 ? `🥇×${p.firstBloods}` : short[id]))
      .join(' ');
    rows.push(
      `| ${medals[i] ?? i + 1} | [@${p.login}](https://github.com/${p.login}) | ${p.xp} | ${p.days.size} | ${p.rank.icon} ${p.rank.name} | ${badges} |`,
    );
  });
  return rows.join('\n');
}

function replaceBlock(text, name, content) {
  const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!re.test(text)) throw new Error(`README.md: missing ${name} markers`);
  return text.replace(re, `$1\n${content}\n$2`);
}

// ---------- Dashboard data ----------

function buildData(days, players) {
  return {
    year: YEAR,
    totalDays: TOTAL_DAYS,
    repo: REPO_URL,
    xpByLevel: XP_BY_LEVEL,
    firstBloodXp: FIRST_BLOOD_XP,
    ranks: [...RANKS].reverse(),
    badges: BADGES,
    days: [...days.values()]
      .sort((a, b) => a.day - b.day)
      .map((d) => ({ ...d, url: `${REPO_URL}/tree/main/days/day-${pad(d.day)}` })),
    players: sortedPlayers(players).map((p) => ({
      login: p.login,
      xp: p.xp,
      days: [...p.days].sort((a, b) => a - b),
      firstBloods: p.firstBloods,
      streak: p.streak,
      badges: p.badges,
      rank: p.rank.name,
    })),
  };
}

function writeIfChanged(path, content) {
  const before = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (before === content) return false;
  writeFileSync(path, content);
  return true;
}

const days = loadDays();
const players = loadPlayers(days);

const readmePath = join(ROOT, 'README.md');
let readme = readFileSync(readmePath, 'utf8');
readme = replaceBlock(readme, 'CALENDAR', renderCalendar(days));
readme = replaceBlock(readme, 'LEADERBOARD', renderLeaderboard(players));
console.log(writeIfChanged(readmePath, readme) ? 'README.md updated' : 'README.md already up to date');

mkdirSync(join(ROOT, 'site'), { recursive: true });
const dataPath = join(ROOT, 'site', 'data.json');
const data = `${JSON.stringify(buildData(days, players), null, 2)}\n`;
console.log(writeIfChanged(dataPath, data) ? 'site/data.json updated' : 'site/data.json already up to date');
