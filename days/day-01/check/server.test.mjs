import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';

const SOLUTION_DIR = process.env.SOLUTION_DIR;
let PORT;
let BASE;
let server;
let serverOutput = '';

// A port nobody else is using, so the tests can only ever reach the solution's own server.
function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.unref();
    probe.on('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

// Never leave the solution's server running, even if the test runner is interrupted.
process.on('exit', () => server?.kill('SIGKILL'));
for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(signal, () => {
    server?.kill('SIGKILL');
    process.exit(1);
  });
}

async function waitForServer(timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) break;
    try {
      await fetch(`${BASE}/health`, { signal: AbortSignal.timeout(500) });
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  throw new Error(
    `Le serveur n'a pas répondu sur le port ${PORT}, celui passé dans la variable d'environnement PORT.\n` +
      `--- sortie du serveur ---\n${serverOutput || '(rien)'}`,
  );
}

const get = (path, init = {}) => fetch(`${BASE}${path}`, { signal: AbortSignal.timeout(2000), ...init });

describe('Jour 01 — serveur HTTP sans framework', () => {
  before(async () => {
    assert.ok(SOLUTION_DIR, 'SOLUTION_DIR manquant');
    const entry = join(SOLUTION_DIR, 'server.js');
    assert.ok(existsSync(entry), 'server.js introuvable dans ton dossier');
    PORT = await freePort();
    BASE = `http://127.0.0.1:${PORT}`;
    server = spawn(process.execPath, [entry], {
      cwd: SOLUTION_DIR,
      env: { PATH: process.env.PATH, PORT: String(PORT) },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    server.stdout.on('data', (d) => (serverOutput += d));
    server.stderr.on('data', (d) => (serverOutput += d));
    await waitForServer();
  });

  after(() => server?.kill('SIGKILL'));

  test('aucune dépendance npm', () => {
    const pkgPath = join(SOLUTION_DIR, 'package.json');
    if (!existsSync(pkgPath)) return;
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    for (const key of ['dependencies', 'devDependencies', 'optionalDependencies']) {
      assert.equal(Object.keys(pkg[key] ?? {}).length, 0, `package.json ne doit pas avoir de ${key}`);
    }
  });

  test('GET / → 200, HTML avec un <h1> « Jour 1 »', async () => {
    const res = await get('/');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^text\/html/);
    const body = await res.text();
    assert.match(body, /<h1[^>]*>[\s\S]*Jour 1[\s\S]*<\/h1>/i, 'il faut un <h1> qui contient « Jour 1 »');
  });

  test('GET /health → 200 text/plain « ok »', async () => {
    const res = await get('/health');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^text\/plain/);
    assert.equal((await res.text()).trim(), 'ok');
  });

  test('la query string est ignorée pour le routing (/health?x=1)', async () => {
    const res = await get('/health?x=1');
    assert.equal(res.status, 200);
  });

  test('GET /api/hello?name=Ada → JSON « Hello Ada! »', async () => {
    const res = await get('/api/hello?name=Ada');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
    assert.deepEqual(await res.json(), { message: 'Hello Ada!' });
  });

  test('GET /api/hello sans name → « Hello world! »', async () => {
    const res = await get('/api/hello');
    assert.deepEqual(await res.json(), { message: 'Hello world!' });
  });

  test('le paramètre name est décodé (name=J%C3%A9r%C3%B4me)', async () => {
    const res = await get('/api/hello?name=J%C3%A9r%C3%B4me');
    assert.deepEqual(await res.json(), { message: 'Hello Jérôme!' });
  });

  for (const path of ['/', '/health', '/api/hello']) {
    test(`POST ${path} → 405 avec Allow: GET`, async () => {
      const res = await get(path, { method: 'POST', body: '{}' });
      assert.equal(res.status, 405);
      assert.match(res.headers.get('allow') ?? '', /\bGET\b/);
    });
  }

  test('chemin inconnu → 404 JSON', async () => {
    const res = await get('/nope');
    assert.equal(res.status, 404);
    assert.match(res.headers.get('content-type') ?? '', /^application\/json/);
    assert.deepEqual(await res.json(), { error: 'Not found' });
  });
});
