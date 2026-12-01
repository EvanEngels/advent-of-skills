#!/usr/bin/env node
// Regenerates the calendar and the leaderboard in README.md from days/ and solutions/.
// Only reads folder names, day.json files and git history: it never runs participant code.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const TOTAL_DAYS = 24;
const XP_BY_LEVEL = { 1: 100, 2: 150, 3: 200 };
const FIRST_BLOOD_XP = 50;
const RANKS = [
  [2500, '🧙 Wizard'],
  [1500, '🚀 Senior'],
  [800, '🛠️ Confirmé'],
  [300, '🧑‍💻 Junior'],
  [0, '🌱 Newbie'],
];
const LOGIN_RE = /^[A-Za-z0-9-]{1,39}$/;
const DAY_DIR_RE = /^day-(\d{2})$/;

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

function loadSolutions(days) {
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

    entries.forEach(({ login }, i) => {
      const key = login.toLowerCase();
      if (!players.has(key)) players.set(key, { login, days: new Set(), techs: new Set(), firstBloods: 0, xp: 0 });
      const p = players.get(key);
      p.days.add(day.day);
      p.techs.add(day.tech.toLowerCase());
      p.xp += day.xp;
      if (i === 0 && Number.isFinite(entries[0].at)) {
        p.firstBloods += 1;
        p.xp += FIRST_BLOOD_XP;
      }
    });
  }
  return players;
}

function badgesOf(p) {
  const badges = [];
  const weeks = [[1, 7], [8, 14], [15, 21]];
  weeks.forEach(([from, to], i) => {
    let all = true;
    for (let d = from; d <= to; d++) if (!p.days.has(d)) all = false;
    if (all) badges.push(`🗓️${i + 1}`);
  });
  if (p.techs.size >= 5) badges.push('🌍');
  if (p.days.size === TOTAL_DAYS) badges.push('🎄');
  if (p.firstBloods > 0) badges.push(p.firstBloods > 1 ? `🥇×${p.firstBloods}` : '🥇');
  return badges.join(' ');
}

const rankOf = (xp) => RANKS.find(([min]) => xp >= min)[1];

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
  const list = [...players.values()].sort(
    (a, b) => b.xp - a.xp || b.days.size - a.days.size || a.login.localeCompare(b.login),
  );
  if (list.length === 0) return '_Personne pour l’instant. Sois le premier à ouvrir une PR !_';
  const medals = ['🥇', '🥈', '🥉'];
  const rows = ['| # | Joueur | XP | Jours | Rang | Badges |', '|:-:|---|--:|:-:|---|---|'];
  list.forEach((p, i) => {
    rows.push(
      `| ${medals[i] ?? i + 1} | [@${p.login}](https://github.com/${p.login}) | ${p.xp} | ${p.days.size} | ${rankOf(p.xp)} | ${badgesOf(p)} |`,
    );
  });
  return rows.join('\n');
}

function replaceBlock(text, name, content) {
  const re = new RegExp(`(<!-- ${name}:START -->)[\\s\\S]*?(<!-- ${name}:END -->)`);
  if (!re.test(text)) throw new Error(`README.md: missing ${name} markers`);
  return text.replace(re, `$1\n${content}\n$2`);
}

const days = loadDays();
const players = loadSolutions(days);
const readmePath = join(ROOT, 'README.md');
const before = readFileSync(readmePath, 'utf8');
let after = replaceBlock(before, 'CALENDAR', renderCalendar(days));
after = replaceBlock(after, 'LEADERBOARD', renderLeaderboard(players));

if (after !== before) {
  writeFileSync(readmePath, after);
  console.log('README.md updated');
} else {
  console.log('README.md already up to date');
}
