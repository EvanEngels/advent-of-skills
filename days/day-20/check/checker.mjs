// Day 20 tests: each test talks HTTP to a fresh copy of the participant's server.
import { fork } from 'node:child_process';
import { existsSync } from 'node:fs';
import http from 'node:http';
import { join, resolve } from 'node:path';
import { isDeepStrictEqual } from 'node:util';

const fichier = join(resolve(process.argv[2]), 'serveur.mjs');
class Echec extends Error {}
const j = (x) => JSON.stringify(x);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

async function demarrer() {
  const enfant = fork(join(import.meta.dirname, 'hote.mjs'), [fichier], { stdio: ['ignore', 'ignore', 'pipe', 'ipc'] });
  let erreurs = '';
  enfant.stderr.on('data', (d) => { erreurs = (erreurs + d).slice(0, 4000); });
  const crash = () => {
    const l = erreurs.split('\n').filter((x) => /Error|serveur\.mjs:\d+/.test(x)).slice(0, 3).map((x) => x.trim().replace(/file:\/\/\S*\//, ''));
    return l.length ? `\nton serveur a affiché :\n  ${l.join('\n  ')}` : '';
  };
  const message = await Promise.race([
    new Promise((ok) => enfant.once('message', ok)),
    new Promise((ok) => enfant.once('exit', () => setTimeout(ok, 50, { erreur: 'serveur.mjs s\'arrête au chargement' }))),
    pause(8000).then(() => ({ erreur: 'le serveur ne démarre pas en 8 s' })),
  ]);
  if (message.erreur) { enfant.kill('SIGKILL'); throw new Echec(message.erreur + crash()); }
  return { enfant, port: message.port, crash };
}

/** Sends one request; `morceaux` (Buffers) are written one by one, chunked, with a short pause in between. */
function envoyer(s, methode, chemin, { json, brut, morceaux, type = 'application/json' } = {}) {
  const corps = json !== undefined ? j(json) : brut;
  const ou = `${methode} ${chemin}${corps === undefined ? '' : ` ${corps.length > 80 ? `(${corps.length} caractères)` : corps}`}`;
  return new Promise((ok, ko) => {
    const headers = {};
    if ((corps !== undefined || morceaux) && type) headers['Content-Type'] = type;
    if (corps !== undefined) headers['Content-Length'] = Buffer.byteLength(corps);
    const req = http.request({ host: '127.0.0.1', port: s.port, method: methode, path: chemin, headers, agent: false }, (res) => {
      const bouts = [];
      res.on('data', (d) => bouts.push(d));
      res.on('end', () => { clearTimeout(minuteur); ok({ ou, statut: res.statusCode, entetes: res.headers, texte: Buffer.concat(bouts).toString() }); });
    });
    const minuteur = setTimeout(() => { req.destroy(); ko(new Echec(`${ou} : pas de réponse en 3 s${s.crash()}`)); }, 3000);
    // The server may close while we still write: leave its answer a moment to arrive.
    req.on('error', (e) => setTimeout(() => { clearTimeout(minuteur); ko(new Echec(`${ou} : connexion coupée (${e.code})${s.crash()}`)); }, 200));
    (async () => {
      for (const m of morceaux ?? []) { req.write(m); await pause(30); }
      req.end(corps);
    })();
  });
}

function attend(r, statut, corps) {
  if (r.statut !== statut) throw new Echec(`${r.ou}\n  statut obtenu : ${r.statut} ${r.texte.slice(0, 120)}\n  attendu       : ${statut}`);
  if (statut === 204) {
    if (r.texte !== '') throw new Echec(`${r.ou} : une réponse 204 n'a pas de corps`);
    return undefined;
  }
  if (!/^application\/json\b/i.test(r.entetes['content-type'] ?? '')) throw new Echec(`${r.ou} : Content-Type ${j(r.entetes['content-type'])}, il faut application/json`);
  let lu;
  try { lu = JSON.parse(r.texte); } catch { throw new Echec(`${r.ou} : la réponse n'est pas du JSON : ${r.texte.slice(0, 120)}`); }
  if (corps !== undefined && !isDeepStrictEqual(lu, corps)) throw new Echec(`${r.ou}\n  obtenu  : ${j(lu)}\n  attendu : ${j(corps)}`);
  if (statut >= 400 && (typeof lu?.erreur !== 'string' || lu.erreur === '')) throw new Echec(`${r.ou} : une erreur doit contenir un texte « erreur » : ${r.texte.slice(0, 120)}`);
  return lu;
}

const ours = { nom: 'Ours en peluche', prix: 12.5, stock: 3 };
const creer = async (s, json) => attend(await envoyer(s, 'POST', '/jouets', { json }), 201);

const tests = {
  'POST /jouets crée un jouet : 201 et Location': async (s) => {
    const r = await envoyer(s, 'POST', '/jouets', { json: ours });
    attend(r, 201, { id: 1, ...ours });
    if (r.entetes.location !== '/jouets/1') throw new Echec(`${r.ou} : Location vaut ${j(r.entetes.location)}, il faut "/jouets/1"`);
    attend(await envoyer(s, 'POST', '/jouets', { json: { nom: '  Train ', prix: 0 }, type: 'application/json; charset=utf-8' }), 201, { id: 2, nom: 'Train', prix: 0, stock: 0 });
  },
  'GET /jouets/:id : 200, ou 404': async (s) => {
    await creer(s, ours);
    attend(await envoyer(s, 'GET', '/jouets/1'), 200, { id: 1, ...ours });
    attend(await envoyer(s, 'GET', '/jouets/1?couleur=rouge'), 200, { id: 1, ...ours });
    for (const c of ['/jouets/2', '/jouets/abc', '/jouets/1abc', '/jouets/__proto__', '/jouets/1/prix', '/rennes', '/']) attend(await envoyer(s, 'GET', c), 404);
  },
  'PATCH modifie seulement les champs donnés': async (s) => {
    await creer(s, ours);
    attend(await envoyer(s, 'PATCH', '/jouets/1', { json: { stock: 0 } }), 200, { id: 1, ...ours, stock: 0 });
    attend(await envoyer(s, 'PATCH', '/jouets/1', { json: { nom: ' Ourson ', prix: 9 } }), 200, { id: 1, nom: 'Ourson', prix: 9, stock: 0 });
    attend(await envoyer(s, 'PATCH', '/jouets/1', { json: { prix: 1, stock: -1 } }), 422);
    attend(await envoyer(s, 'PATCH', '/jouets/1', { json: { id: 7 } }), 422);
    attend(await envoyer(s, 'GET', '/jouets/1'), 200, { id: 1, nom: 'Ourson', prix: 9, stock: 0 });
    attend(await envoyer(s, 'PATCH', '/jouets/9', { json: { stock: 1 } }), 404);
  },
  'DELETE : 204, puis 404, et l\'id ne resert jamais': async (s) => {
    await creer(s, ours);
    await creer(s, ours);
    attend(await envoyer(s, 'DELETE', '/jouets/2'), 204);
    attend(await envoyer(s, 'GET', '/jouets/2'), 404);
    attend(await envoyer(s, 'DELETE', '/jouets/2'), 404);
    const nouveau = await creer(s, ours);
    if (nouveau.id !== 3) throw new Echec(`après avoir supprimé le jouet 2, le suivant a l'id ${nouveau.id} : il faut 3`);
  },
  'validation : 422, avec le détail par champ': async (s) => {
    for (const [json, champs] of [
      [{}, ['nom', 'prix']], [{ nom: '   ', prix: 1 }, ['nom']], [{ nom: 'x'.repeat(51), prix: 1 }, ['nom']], [{ nom: 12, prix: 1 }, ['nom']],
      [{ nom: 'Train', prix: '12' }, ['prix']], [{ nom: 'Train', prix: -1 }, ['prix']], [{ nom: 'Train', prix: null }, ['prix']],
      [{ nom: 'Train', prix: 1, stock: 1.5 }, ['stock']], [{ nom: '', prix: -1, stock: 'a' }, ['nom', 'prix', 'stock']], [{ nom: 'Train', prix: 1, id: 99 }, ['id']],
    ]) {
      const r = await envoyer(s, 'POST', '/jouets', { json });
      const lu = attend(r, 422);
      const cles = Object.keys(lu.champs ?? {}).sort();
      if (!isDeepStrictEqual(cles, champs.sort())) throw new Echec(`${r.ou}\n  « champs » signale : ${j(cles)}\n  attendu            : ${j(champs)}`);
    }
    for (const json of [[], null, 'train', 3]) attend(await envoyer(s, 'POST', '/jouets', { json }), 422);
    attend(await envoyer(s, 'POST', '/jouets', { json: { nom: 'x'.repeat(50), prix: 1 } }), 201);
    const { total } = attend(await envoyer(s, 'GET', '/jouets'), 200);
    if (total !== 1) throw new Echec(`après 14 jouets refusés et 1 accepté, il y a ${total} jouet(s)`);
  },
  'GET /jouets : pagination et recherche': async (s) => {
    attend(await envoyer(s, 'GET', '/jouets'), 200, { total: 0, page: 1, limite: 10, jouets: [] });
    const tous = [];
    for (let i = 1; i <= 12; i++) tous.push(await creer(s, { nom: i % 3 ? `Train ${i}` : `Ours ${i}`, prix: i }));
    attend(await envoyer(s, 'GET', '/jouets'), 200, { total: 12, page: 1, limite: 10, jouets: tous.slice(0, 10) });
    attend(await envoyer(s, 'GET', '/jouets?page=2'), 200, { total: 12, page: 2, limite: 10, jouets: tous.slice(10) });
    attend(await envoyer(s, 'GET', '/jouets?page=3&limite=5'), 200, { total: 12, page: 3, limite: 5, jouets: tous.slice(10) });
    attend(await envoyer(s, 'GET', '/jouets?page=9'), 200, { total: 12, page: 9, limite: 10, jouets: [] });
    const ourses = tous.filter((t) => t.nom.startsWith('Ours'));
    attend(await envoyer(s, 'GET', '/jouets?q=OURS&limite=3'), 200, { total: 4, page: 1, limite: 3, jouets: ourses.slice(0, 3) });
    attend(await envoyer(s, 'GET', '/jouets?q=ours%201'), 200, { total: 1, page: 1, limite: 10, jouets: [tous[11]] });
    for (const p of ['page=0', 'page=-1', 'page=abc', 'page=1.5', 'page=', 'limite=0', 'limite=101']) attend(await envoyer(s, 'GET', `/jouets?${p}`), 400);
  },
  'JSON invalide : 400, mauvais Content-Type : 415': async (s) => {
    for (const brut of ['{"nom": "Train"', 'nom=Train', '']) attend(await envoyer(s, 'POST', '/jouets', { brut }), 400);
    attend(await envoyer(s, 'POST', '/jouets', { json: ours, type: 'text/plain' }), 415);
    attend(await envoyer(s, 'POST', '/jouets', { json: ours, type: null }), 415);
    await creer(s, ours);
  },
  'mauvaise méthode : 405 et Allow': async (s) => {
    for (const [m, c, voulu] of [['DELETE', '/jouets', 'GET,POST'], ['PUT', '/jouets/1', 'DELETE,GET,PATCH']]) {
      const r = await envoyer(s, m, c);
      attend(r, 405);
      const allow = (r.entetes.allow ?? '').split(',').map((x) => x.trim()).filter((x) => x && x !== 'HEAD' && x !== 'OPTIONS').sort().join();
      if (allow !== voulu) throw new Echec(`${r.ou} : Allow vaut ${j(r.entetes.allow)}, il faut ${voulu.replaceAll(',', ', ')}`);
    }
  },
  'corps de plus de 100 000 octets : 413': async (s) => {
    const gros = `{"nom":"Train","prix":1${' '.repeat(150_000)}}`;
    attend(await envoyer(s, 'POST', '/jouets', { brut: gros }), 413);
    attend(await envoyer(s, 'POST', '/jouets', { morceaux: [Buffer.from(gros.slice(0, 60_000)), Buffer.from(gros.slice(60_000))] }), 413);
    attend(await envoyer(s, 'POST', '/jouets', { brut: `{"nom":"Train","prix":1${' '.repeat(90_000)}}` }), 201);
  },
  'corps reçu en morceaux, coupé au milieu d\'un accent': async (s) => {
    const octets = Buffer.from(j({ nom: 'Épée en bois 🎄', prix: 5 }));
    const sapin = octets.indexOf(Buffer.from('🎄'));
    const morceaux = [octets.subarray(0, 9), octets.subarray(9, sapin + 2), octets.subarray(sapin + 2)];
    attend(await envoyer(s, 'POST', '/jouets', { morceaux }), 201, { id: 1, nom: 'Épée en bois 🎄', prix: 5, stock: 0 });
  },
};

const bilan = { pass: 0, fail: 0, skipped: 0 };
function dire(nom, probleme) {
  bilan[probleme ? 'fail' : 'pass']++;
  console.log(`${probleme ? '✖' : '✔'} ${nom}`);
  if (probleme) for (const l of probleme.split('\n')) console.log(`  ${l}`);
}
const texte = (e) => (e instanceof Echec ? e.message : `${e.name} : ${e.message}`);

let charge = true;
try {
  if (!existsSync(fichier)) throw new Echec('fichier serveur.mjs introuvable');
  (await demarrer()).enfant.kill('SIGKILL');
  dire('serveur.mjs exporte creerServeur() et démarre');
} catch (e) {
  charge = false;
  dire('serveur.mjs exporte creerServeur() et démarre', texte(e));
}
for (const [nom, test] of Object.entries(tests)) {
  if (!charge) { bilan.skipped++; console.log(`﹣ ${nom} # SKIP le serveur ne démarre pas`); continue; }
  let s;
  try { s = await demarrer(); await test(s); dire(nom); } catch (e) { dire(nom, texte(e)); }
  s?.enfant.kill('SIGKILL');
}
console.log(`ℹ tests ${Object.keys(tests).length + 1}`);
for (const [k, n] of Object.entries(bilan)) console.log(`ℹ ${k} ${n}`);
process.exit(bilan.fail + bilan.skipped > 0 ? 1 : 0);
