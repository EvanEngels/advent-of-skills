// Day 2 tests: build the participant's image, inspect it, run it, stop it.
// Every run uses its own image tag, container name and a host port picked by Docker,
// so a leftover container or another local server can never answer in its place.
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';

const SOLUTION_DIR = process.env.SOLUTION_DIR;
if (!SOLUTION_DIR) throw new Error('SOLUTION_DIR is not set');

const RUN_ID = randomBytes(4).toString('hex');
const IMAGE = `aos-day02-${RUN_ID}`;
const CONTAINER = `aos-day02-${RUN_ID}`;
const SCAN_CONTAINER = `aos-day02-scan-${RUN_ID}`;
const TOKEN = `aos-sentinel-${randomBytes(12).toString('hex')}`;

const MAX_SIZE_MB = 300;
const STOP_LIMIT_MS = 3000;
const BUILD_TIMEOUT_MS = 8 * 60_000;

const state = { built: false, info: null, port: null, hostPort: null, running: false };
let context = null;

// ---------- helpers ----------

function run(cmd, args, { timeoutMs = 60_000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, timeoutMs);
    child.on('error', (err) => { clearTimeout(timer); resolve({ code: -1, stdout, stderr: String(err), timedOut }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code: code ?? -1, stdout, stderr, timedOut }); });
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tail = (text, n = 25) => text.trim().split('\n').slice(-n).join('\n');

function cleanup() {
  spawnSync('docker', ['rm', '-f', CONTAINER, SCAN_CONTAINER], { stdio: 'ignore' });
  spawnSync('docker', ['rmi', '-f', IMAGE], { stdio: 'ignore' });
  if (context) rmSync(context, { recursive: true, force: true });
  context = null;
}
process.on('exit', cleanup);
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => { cleanup(); process.exit(1); });
}
after(cleanup);

function needsBuild(t) {
  if (state.built) return true;
  t.skip("l'image n'a pas pu être construite (voir le test « l'image se construit »)");
  return false;
}

function needsRunning(t) {
  if (!needsBuild(t)) return false;
  if (state.running) return true;
  t.skip("le conteneur n'a pas pu démarrer (voir les tests précédents)");
  return false;
}

// Reads every FROM of the Dockerfile, resolving the global ARGs declared before the first FROM.
function parseFroms(text) {
  const lines = text.replace(/\\\r?\n/g, ' ').split(/\r?\n/);
  const args = {};
  const stages = new Set();
  const froms = [];
  let seenFrom = false;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(\w+)\s+(.*)$/);
    if (!m) continue;
    const instr = m[1].toUpperCase();
    const rest = m[2].trim();
    if (instr === 'ARG' && !seenFrom) {
      for (const tok of rest.split(/\s+/)) {
        const eq = tok.indexOf('=');
        if (eq > 0) args[tok.slice(0, eq)] = tok.slice(eq + 1).replace(/^["']|["']$/g, '');
      }
    }
    if (instr === 'FROM') {
      seenFrom = true;
      const parts = rest.split(/\s+/).filter((p) => !p.startsWith('--'));
      const image = (parts[0] ?? '').replace(
        /\$\{(\w+)(?::?-([^}]*))?\}|\$(\w+)/g,
        (all, a, def, b) => args[a ?? b] ?? def ?? all,
      );
      const alias = parts[1]?.toUpperCase() === 'AS' ? parts[2] : undefined;
      froms.push({ image, line, isStage: stages.has(image.toLowerCase()) });
      if (alias) stages.add(alias.toLowerCase());
    }
  }
  return froms;
}

function pinProblem(image) {
  if (image === 'scratch') return null;
  if (image.includes('$')) return 'une variable non résolue : donne-lui une valeur par défaut avec ARG avant le FROM';
  if (/@sha256:[a-f0-9]{64}$/i.test(image)) return null;
  const name = image.slice(image.lastIndexOf('/') + 1);
  const colon = name.indexOf(':');
  if (colon === -1) return "pas de tag : Docker prend alors « latest », qui change sans prévenir";
  const tag = name.slice(colon + 1);
  if (tag.toLowerCase() === 'latest') return "« latest » change sans prévenir";
  if (!/\d/.test(tag)) return `le tag « ${tag} » ne fixe aucune version et bouge dans le temps`;
  return null;
}

// Streams `docker export` and looks for the sentinel token without loading the whole image in memory.
function exportContains(container, needle) {
  return new Promise((resolve, reject) => {
    const child = spawn('docker', ['export', container], { stdio: ['ignore', 'pipe', 'pipe'] });
    const pattern = Buffer.from(needle);
    let carry = Buffer.alloc(0);
    let found = false;
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      if (found) return;
      const buf = Buffer.concat([carry, chunk]);
      if (buf.indexOf(pattern) !== -1) {
        found = true;
        child.kill('SIGKILL');
        return;
      }
      carry = buf.subarray(Math.max(0, buf.length - pattern.length + 1));
    });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (found) resolve(true);
      else if (code === 0) resolve(false);
      else reject(new Error(`docker export failed: ${tail(stderr, 5)}`));
    });
  });
}

async function containerState() {
  const r = await run('docker', ['inspect', '--format', '{{json .State}}', CONTAINER]);
  if (r.code !== 0) return null;
  return JSON.parse(r.stdout);
}

async function containerLogs() {
  const r = await run('docker', ['logs', '--tail', '20', CONTAINER]);
  return tail(`${r.stdout}\n${r.stderr}`, 20) || '(aucun log)';
}

async function getHealth(path) {
  const res = await fetch(`http://127.0.0.1:${state.hostPort}${path}`, { signal: AbortSignal.timeout(2000) });
  return { status: res.status, body: await res.text() };
}

// ---------- copy the solution into a throwaway build context, with two bait files ----------

context = mkdtempSync(join(tmpdir(), 'aos-day02-'));
cpSync(SOLUTION_DIR, context, { recursive: true });
// A real project often has a .env with secrets and a node_modules next to the Dockerfile.
// Neither must end up in the image.
writeFileSync(join(context, '.env'), `API_KEY=${TOKEN}\n`);
mkdirSync(join(context, 'node_modules', 'aos-sentinel'), { recursive: true });
writeFileSync(join(context, 'node_modules', 'aos-sentinel', 'index.js'), `module.exports = '${TOKEN}';\n`);

// ---------- tests ----------

test('le dossier contient un Dockerfile et un .dockerignore', () => {
  assert.ok(existsSync(join(SOLUTION_DIR, 'Dockerfile')), 'Fichier Dockerfile introuvable (nom exact : « Dockerfile »).');
  assert.ok(existsSync(join(SOLUTION_DIR, '.dockerignore')), 'Fichier .dockerignore introuvable.');
});

test("chaque FROM fixe une version de l'image de base", () => {
  const file = join(SOLUTION_DIR, 'Dockerfile');
  assert.ok(existsSync(file), 'Pas de Dockerfile.');
  const froms = parseFroms(readFileSync(file, 'utf8'));
  assert.ok(froms.length > 0, 'Le Dockerfile ne contient aucun FROM.');
  for (const { image, line, isStage } of froms) {
    if (isStage) continue;
    const problem = pinProblem(image);
    assert.equal(problem, null, `« ${line} » : ${problem}.`);
  }
});

test("l'image se construit", async () => {
  const r = await run('docker', ['build', '--tag', IMAGE, context], { timeoutMs: BUILD_TIMEOUT_MS });
  assert.ok(!r.timedOut, `Le build a dépassé ${BUILD_TIMEOUT_MS / 60_000} minutes.`);
  assert.equal(r.code, 0, `docker build a échoué :\n${tail(r.stderr || r.stdout)}`);
  const inspect = await run('docker', ['image', 'inspect', '--format', '{{json .}}', IMAGE]);
  assert.equal(inspect.code, 0, `Image introuvable après le build : ${tail(inspect.stderr, 5)}`);
  state.info = JSON.parse(inspect.stdout);
  state.built = true;
});

test(`l'image pèse moins de ${MAX_SIZE_MB} Mo`, (t) => {
  if (!needsBuild(t)) return;
  const mb = Math.round(state.info.Size / 1e6);
  assert.ok(
    mb < MAX_SIZE_MB,
    `L'image pèse ${mb} Mo. Regarde du côté des variantes plus légères de l'image de base.`,
  );
});

test('le conteneur ne tourne pas en root', (t) => {
  if (!needsBuild(t)) return;
  const user = String(state.info.Config?.User ?? '').trim();
  const name = user.split(':')[0];
  assert.ok(
    name !== '' && name !== 'root' && name !== '0',
    user === ''
      ? "Aucun utilisateur défini : le processus tourne en root dans le conteneur."
      : `L'utilisateur « ${user} » est root.`,
  );
});

test('un port est déclaré avec EXPOSE', (t) => {
  if (!needsBuild(t)) return;
  const ports = Object.keys(state.info.Config?.ExposedPorts ?? {})
    .filter((p) => p.endsWith('/tcp'))
    .map((p) => Number.parseInt(p, 10))
    .sort((a, b) => a - b);
  assert.ok(ports.length > 0, "Aucun port TCP déclaré avec EXPOSE : les tests ne savent pas où joindre ton serveur.");
  state.port = ports[0];
});

test("l'image ne contient ni le .env ni le node_modules du dossier", async (t) => {
  if (!needsBuild(t)) return;
  const create = await run('docker', ['create', '--name', SCAN_CONTAINER, IMAGE, '/aos-noop']);
  assert.equal(create.code, 0, `docker create a échoué : ${tail(create.stderr, 5)}`);
  try {
    const leaked = await exportContains(SCAN_CONTAINER, TOKEN);
    assert.ok(
      !leaked,
      "Les tests ont ajouté un .env et un node_modules/ dans ton dossier avant le build, et on les retrouve dans l'image. Un vrai .env, ce sont des secrets embarqués dans l'image.",
    );
  } finally {
    await run('docker', ['rm', '-f', SCAN_CONTAINER]);
  }
});

test('le serveur répond sur le port exposé : GET /health → 200 ok', async (t) => {
  if (!needsBuild(t)) return;
  if (!state.port) { t.skip('pas de port EXPOSE'); return; }

  const args = ['run', '--detach', '--name', CONTAINER,
    '--publish', `127.0.0.1::${state.port}`,
    '--memory', '256m', '--pids-limit', '256'];
  // Faster checks during the test, same command as the image's HEALTHCHECK.
  if (state.info.Config?.Healthcheck?.Test?.length && state.info.Config.Healthcheck.Test[0] !== 'NONE') {
    args.push('--health-interval', '2s', '--health-timeout', '3s', '--health-start-period', '20s', '--health-retries', '3');
  }
  args.push(IMAGE);
  const started = await run('docker', args);
  assert.equal(started.code, 0, `docker run a échoué :\n${tail(started.stderr, 10)}`);

  // Docker picks a free host port for this container only: nothing else can answer on it.
  const mapped = await run('docker', ['port', CONTAINER, `${state.port}/tcp`]);
  assert.equal(mapped.code, 0, `Impossible de lire le port publié : ${tail(mapped.stderr, 5)}`);
  state.hostPort = Number(mapped.stdout.trim().split('\n')[0].split(':').pop());
  state.running = true;

  let last = 'aucune réponse';
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    const s = await containerState();
    if (!s?.Running) {
      state.running = false;
      assert.fail(`Le conteneur s'est arrêté (code ${s?.ExitCode}). Ses logs :\n${await containerLogs()}`);
    }
    try {
      const { status, body } = await getHealth('/health');
      if (status === 200 && body.trim() === 'ok') return;
      last = `statut ${status}, corps « ${body.slice(0, 80)} »`;
    } catch (err) {
      last = err.name === 'TimeoutError' ? 'pas de réponse en 2 s' : 'connexion refusée ou coupée';
    }
    await sleep(500);
  }
  assert.fail(
    `GET /health sur le port ${state.port} du conteneur : ${last}. ` +
    "Vérifie que le serveur écoute bien sur ce port, et sur toutes les interfaces du conteneur, pas seulement 127.0.0.1. " +
    `Logs du conteneur :\n${await containerLogs()}`,
  );
});

test('le HEALTHCHECK passe au vert', async (t) => {
  if (!needsRunning(t)) return;
  const hc = state.info.Config?.Healthcheck?.Test;
  assert.ok(hc?.length && hc[0] !== 'NONE', "Aucun HEALTHCHECK dans l'image.");

  const deadline = Date.now() + 40_000;
  let health = null;
  while (Date.now() < deadline) {
    const s = await containerState();
    health = s?.Health;
    if (health?.Status === 'healthy') return;
    if (health?.Status === 'unhealthy') break;
    if (!s?.Running) break;
    await sleep(1000);
  }
  const lastLog = health?.Log?.at(-1);
  assert.fail(
    `Statut : ${health?.Status ?? 'inconnu'}. ` +
    (lastLog ? `Dernier essai : code ${lastLog.ExitCode}, sortie « ${String(lastLog.Output).trim().slice(0, 200)} ». ` : '') +
    "La commande du HEALTHCHECK tourne dans le conteneur : elle n'a que les outils présents dans l'image.",
  );
});

test(`docker stop arrête le conteneur en moins de ${STOP_LIMIT_MS / 1000} s`, async (t) => {
  if (!needsRunning(t)) return;
  const t0 = Date.now();
  const r = await run('docker', ['stop', '--time', '10', CONTAINER], { timeoutMs: 20_000 });
  const ms = Date.now() - t0;
  state.running = false;
  assert.equal(r.code, 0, `docker stop a échoué : ${tail(r.stderr, 5)}`);

  // The port must be dead now: proves the answers above really came from this container.
  let stillAnswers = false;
  try { await getHealth('/health'); stillAnswers = true; } catch { /* expected */ }
  assert.ok(!stillAnswers, 'Le port répond encore après docker stop : ce ne sont pas les réponses de ton conteneur.');

  assert.ok(
    ms < STOP_LIMIT_MS,
    `docker stop a pris ${(ms / 1000).toFixed(1)} s : le processus n'a pas réagi à SIGTERM et Docker a fini par le tuer (SIGKILL). ` +
    'Demande-toi quel processus reçoit le signal dans le conteneur, et ce qu\'il en fait.',
  );
});
