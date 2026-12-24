// Day 24 tests: parse the SVG and check its geometry. Each test runs in its own process, so an endless loop only costs itself.
import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const fichier = join(resolve(process.argv[2]), 'sapin.mjs');
class Echec extends Error {}
const j = (x) => JSON.stringify(x);
const verifie = (ok, probleme) => { if (!ok) throw new Echec(probleme); };

// ---------- A small strict XML parser: enough for an SVG without DTD or CDATA ----------
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };
function decoder(texte) {
  return texte.replace(/&([^;&\s]*;)?/g, (tout, nom) => {
    if (nom) {
      const e = nom.slice(0, -1);
      if (Object.hasOwn(ENTITES, e)) return ENTITES[e];
      const code = /^#x([0-9a-f]+)$/i.exec(e) ? parseInt(e.slice(2), 16) : /^#(\d+)$/.exec(e) ? Number(e.slice(1)) : -1;
      if (code > 0 && code <= 0x10ffff) return String.fromCodePoint(code);
    }
    throw new Echec(`SVG invalide : « ${tout} » n'est pas une entité XML. Un & dans du texte s'écrit &amp;`);
  });
}
function lire(xml) {
  const document = { nom: '', attributs: {}, enfants: [], texte: '' };
  const pile = [document];
  const jeton = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<\/([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"<]*"|'[^'<]*'))*)\s*(\/?)>|([^<]+)|</g;
  let position = 0;
  for (const m of xml.matchAll(jeton)) {
    const courant = pile.at(-1);
    if (m[1]) {
      verifie(pile.length > 1 && courant.nom === m[1], `SVG invalide : </${m[1]}> ne ferme pas <${courant.nom || 'rien'}>`);
      pile.pop();
    } else if (m[2]) {
      const e = { nom: m[2], attributs: {}, enfants: [], texte: '', parent: courant, position: position++ };
      for (const a of m[3].matchAll(/([\w:.-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
        verifie(!Object.hasOwn(e.attributs, a[1]), `SVG invalide : <${m[2]}> a deux fois l'attribut ${a[1]}`);
        e.attributs[a[1]] = decoder(a[2] ?? a[3]);
      }
      courant.enfants.push(e);
      if (!m[4]) pile.push(e);
    } else if (m[5]) {
      const t = decoder(m[5]);
      verifie(pile.length > 1 || t.trim() === '', `SVG invalide : du texte est hors de la balise <svg> : ${j(t.trim().slice(0, 40))}`);
      courant.texte += t;
    } else if (m[0] === '<') {
      throw new Echec(`SVG invalide près de : ${xml.slice(m.index, m.index + 60).split('\n')[0]}`);
    }
  }
  verifie(pile.length === 1, `SVG invalide : <${pile.at(-1).nom}> n'est jamais fermée`);
  verifie(document.enfants.length === 1 && document.enfants[0].nom === 'svg', 'le résultat doit être une seule balise <svg>');
  return document.enfants[0];
}
const tous = (e) => [e, ...e.enfants.flatMap(tous)];

// ---------- Reading the drawing ----------
function nombre(e, attribut) {
  const brut = e.attributs[attribut];
  verifie(brut !== undefined && brut.trim() !== '' && Number.isFinite(Number(brut)), `<${e.nom} class="${e.attributs.class}"> : ${attribut} vaut ${j(brut)}, il faut un nombre`);
  return Number(brut);
}
function lirePoints(e) {
  const v = (e.attributs.points ?? '').trim().split(/[\s,]+/).map(Number);
  verifie(v.length % 2 === 0 && v.every(Number.isFinite), `<polygon class="${e.attributs.class}"> : points ${j(e.attributs.points)} est invalide`);
  return Array.from({ length: v.length / 2 }, (_, i) => [v[2 * i], v[2 * i + 1]]);
}

function dessin(options) {
  const xml = sapin(options);
  verifie(typeof xml === 'string', `sapin(${j(options) ?? ''}) doit renvoyer un texte, pas ${xml === null ? 'null' : typeof xml}`);
  const svg = lire(xml);
  const elements = tous(svg);
  const classe = (nom, balise) => elements.filter((e) => (e.attributs.class ?? '').split(/\s+/).includes(nom)).map((e) => {
    verifie(e.nom === balise, `class="${nom}" doit être sur un <${balise}>, pas sur un <${e.nom}>`);
    for (let p = e; p?.nom; p = p.parent) verifie(!p.attributs.transform, `<${p.nom}> a un attribut transform : écris directement les bonnes coordonnées`);
    return e;
  });
  const un = (nom, balise) => {
    const liste = classe(nom, balise);
    verifie(liste.length === 1, `il faut exactement un <${balise} class="${nom}">, il y en a ${liste.length}`);
    return liste[0];
  };
  const etages = () => classe('etage', 'polygon').map((e) => {
    const p = lirePoints(e);
    verifie(p.length === 3, `un étage est un triangle : 3 points, pas ${p.length}`);
    const [haut, a, b] = p.sort((x, y) => x[1] - y[1]);
    verifie(Math.abs(a[1] - b[1]) < 0.1, `la base d'un étage doit être horizontale : ${e.attributs.points}`);
    verifie(Math.abs(haut[0] - 200) < 0.1 && Math.abs(a[0] + b[0] - 400) < 0.2, `chaque étage est centré sur x = 200 : ${e.attributs.points}`);
    return { haut: haut[1], bas: a[1], demi: Math.abs(a[0] - b[0]) / 2, position: e.position };
  });
  return { xml, svg, elements, classe, un, etages };
}

const EPS = 0.05; // rounding of the coordinates
/** How deep inside this tier the point is: its distance to the closest side, negative outside. */
function profondeur(x, y, t) {
  const h = t.bas - t.haut, cote = Math.hypot(h, t.demi);
  return Math.min(t.bas - y, ((y - t.haut) * t.demi - Math.abs(x - 200) * h) / cote);
}

function verifierEtages(d, voulu) {
  const e = d.etages();
  verifie(e.length === voulu, `etages: ${voulu} → ${e.length} <polygon class="etage">`);
  e.forEach((t, i) => {
    verifie(t.haut >= 0 && t.bas <= 500 && t.demi <= 200, `l'étage ${i + 1} sort de l'image`);
    verifie(t.bas - t.haut > 1, `l'étage ${i + 1} est tout plat`);
    if (i === 0) return;
    const p = e[i - 1];
    verifie(t.demi > p.demi && t.bas > p.bas && t.haut > p.haut, `l'étage ${i + 1} doit être plus bas et plus large que l'étage ${i} (écris-les du haut vers le bas)`);
    verifie(t.haut < p.bas, `il y a un trou entre les étages ${i} et ${i + 1} : ils doivent se chevaucher`);
  });
  return e;
}

function verifierBoules(d, voulu) {
  const etages = d.etages();
  const boules = d.classe('boule', 'circle').map((e) => ({ x: nombre(e, 'cx'), y: nombre(e, 'cy'), r: nombre(e, 'r'), fill: e.attributs.fill, position: e.position }));
  verifie(boules.length === voulu, `boules: ${voulu} → ${boules.length} <circle class="boule">`);
  const dernier = Math.max(...etages.map((t) => t.position));
  boules.forEach((b, i) => {
    const nom = `la boule ${i + 1} (cx=${b.x}, cy=${b.y}, r=${b.r})`;
    verifie(b.r >= 3, `${nom} est trop petite : rayon 3 au minimum`);
    verifie(b.fill, `${nom} n'a pas d'attribut fill`);
    verifie(b.position > dernier, `${nom} est écrite avant un étage : il la cachera`);
    verifie(etages.some((t) => profondeur(b.x, b.y, t) >= b.r - EPS), `${nom} dépasse du sapin : elle doit tenir entièrement dans un étage`);
    for (let k = 0; k < i; k++) {
      const c = boules[k];
      verifie(Math.hypot(b.x - c.x, b.y - c.y) >= b.r + c.r - EPS, `${nom} touche la boule ${k + 1} (cx=${c.x}, cy=${c.y}, r=${c.r})`);
    }
  });
  if (voulu >= 10) {
    const n = new Set(boules.map((b) => b.fill.toLowerCase())).size;
    verifie(n >= 3, `${voulu} boules, mais ${n} couleur(s) : il en faut au moins 3`);
  }
  return boules;
}

// ---------- The tests ----------
let sapin;
const tests = {
  'sapin() renvoie un SVG valide de 400 × 500': () => {
    const { svg } = dessin();
    verifie(svg.attributs.xmlns === 'http://www.w3.org/2000/svg', 'la balise <svg> doit avoir xmlns="http://www.w3.org/2000/svg", sinon le fichier ne s\'affiche pas');
    verifie((svg.attributs.viewBox ?? '').trim().split(/[\s,]+/).join(' ') === '0 0 400 500', `viewBox vaut ${j(svg.attributs.viewBox)}, il faut "0 0 400 500"`);
  },
  'les étages : des triangles qui s\'élargissent et se chevauchent': () => {
    for (const etages of [5, 1, 2, 10]) verifierEtages(dessin({ etages }), etages);
  },
  'le tronc sort sous le dernier étage': () => {
    for (const etages of [1, 5, 10]) {
      const d = dessin({ etages });
      const t = d.un('tronc', 'rect'), bas = d.etages().at(-1);
      const [x, y, l, h] = ['x', 'y', 'width', 'height'].map((a) => nombre(t, a));
      verifie(Math.abs(x + l / 2 - 200) < 0.1, `le tronc doit être centré sur x = 200, son milieu est à ${x + l / 2}`);
      verifie(l > 0 && l < 2 * bas.demi, 'le tronc doit être moins large que le dernier étage');
      verifie(y <= bas.bas + EPS && y > bas.haut, `le tronc commence à y = ${y} : il doit toucher le dernier étage, qui finit à ${bas.bas}`);
      verifie(y + h > bas.bas + 1 && y + h <= 500, `le tronc finit à y = ${y + h} : il doit dépasser sous le sapin, sans sortir de l'image`);
    }
  },
  'une étoile à cinq branches, au sommet': () => {
    const d = dessin();
    const p = lirePoints(d.un('etoile', 'polygon'));
    verifie(p.length === 10, `une étoile à 5 branches a 10 points : 5 pointes et 5 creux. Ici : ${p.length}`);
    const cx = p.reduce((s, q) => s + q[0], 0) / 10, cy = p.reduce((s, q) => s + q[1], 0) / 10;
    const r = p.map(([x, y]) => Math.hypot(x - cx, y - cy));
    const [pairs, impairs] = [0, 1].map((k) => r.filter((_, i) => i % 2 === k));
    verifie(Math.min(...pairs) > Math.max(...impairs) * 1.2 || Math.min(...impairs) > Math.max(...pairs) * 1.2, 'les points de l\'étoile doivent alterner : loin du centre, près du centre, loin…');
    const angles = p.map(([x, y]) => Math.atan2(y - cy, x - cx));
    const tours = angles.map((a, i) => { const e = angles[(i + 1) % 10] - a; return e - 2 * Math.PI * Math.round(e / (2 * Math.PI)); });
    verifie(tours.every((e) => Math.abs(Math.abs(e) - Math.PI / 5) < 0.1 && Math.sign(e) === Math.sign(tours[0])), 'les points de l\'étoile doivent tourner autour du centre, un tous les 36°');
    const pointe = p.reduce((a, b) => (b[1] < a[1] ? b : a));
    verifie(Math.abs(cx - 200) < 0.5 && Math.abs(pointe[0] - 200) < 0.5, 'l\'étoile doit être centrée sur x = 200, une pointe vers le haut');
    const { haut } = d.etages()[0];
    verifie(pointe[1] >= 0 && pointe[1] < haut && Math.max(...p.map((q) => q[1])) >= haut - EPS, `l'étoile doit toucher le sommet du sapin (y = ${haut}) et dépasser au-dessus, sans sortir de l'image`);
  },
  'les boules : le bon nombre, dans le sapin, sans se toucher': () => {
    for (const o of [{}, { boules: 0 }, { boules: 1 }, { boules: 60 }, { boules: 60, etages: 1 }, { boules: 60, etages: 10 }]) verifierBoules(dessin(o), o.boules ?? 24);
  },
  'le message s\'affiche tel quel, quels que soient ses caractères': () => {
    for (const message of ['Joyeux Noël', 'Tom & Léa <3 "2026"', '</text><script>alert(1)</script>', '&amp; déjà échappé', '$& $1 🎄']) {
      const d = dessin({ message });
      const t = d.un('message', 'text');
      verifie(t.enfants.length === 0 && t.texte.trim() === message, `message ${j(message)} : on lit ${j(t.texte.trim())} dans l'image`);
      const titre = d.svg.enfants.find((e) => e.nom === 'title');
      verifie(titre?.texte.trim() === message, `message ${j(message)} : le <title>, lu par les lecteurs d'écran, contient ${j(titre?.texte.trim())}`);
    }
    const defaut = dessin();
    verifie(defaut.un('message', 'text').texte.trim() === 'Joyeux Noël', 'sans message, il faut « Joyeux Noël »');
  },
  'même graine, même sapin ; autre graine, autre sapin': () => {
    const a = sapin({ graine: 1 });
    const places = (graine) => dessin({ graine }).classe('boule', 'circle').map((e) => `${e.attributs.cx},${e.attributs.cy}`).sort().join(' ');
    const vus = new Set([1, 2, 3, 4, 5, 0].map(places));
    verifie(vus.size === 6, `6 graines différentes donnent seulement ${vus.size} placement(s) des boules`);
    verifie(sapin({ graine: 1 }) === a, 'deux appels avec la graine 1 donnent deux sapins différents : n\'utilise que le générateur fourni, créé à chaque appel');
    verifie(sapin() === sapin({ etages: 5, boules: 24, graine: 24, message: 'Joyeux Noël' }), 'sapin() doit être identique à sapin({ etages: 5, boules: 24, graine: 24, message: "Joyeux Noël" })');
  },
  'une option invalide donne une RangeError': () => {
    for (const o of [{ etages: 0 }, { etages: 11 }, { etages: 2.5 }, { etages: '5' }, { boules: -1 }, { boules: 61 }, { boules: NaN }, { boules: null }]) {
      const texte = `sapin({ ${Object.entries(o).map(([k, v]) => `${k}: ${typeof v === 'string' ? j(v) : v}`)} })`;
      try { sapin(o); } catch (e) {
        verifie(e instanceof RangeError, `${texte} : il faut une RangeError, pas ${e?.name ?? e}`);
        continue;
      }
      throw new Echec(`${texte} est accepté`);
    }
  },
  'l\'image se suffit à elle-même, sans script': () => {
    for (const e of dessin().elements) {
      verifie(!['script', 'foreignObject', 'image', 'iframe'].includes(e.nom), `<${e.nom}> est interdit : tout est dessiné avec des formes`);
      for (const [a, v] of Object.entries(e.attributs)) {
        verifie(!/^on/i.test(a), `<${e.nom} ${a}="…"> : pas de code dans l'image`);
        verifie(a.startsWith('xmlns') || !/https?:|\/\/|javascript:/i.test(v), `<${e.nom} ${a}=${j(v)}> : l'image ne doit rien charger d'extérieur`);
      }
      verifie(e.nom !== 'style' || !/@import|url\(\s*['"]?(?!#)/i.test(e.texte), '<style> ne doit rien charger d\'extérieur');
    }
  },
  '80 sapins aléatoires': () => {
    const depart = Number.parseInt(process.env.SEED ?? '', 10) || 1 + Math.floor(Math.random() * 999_999);
    let etat = depart;
    const de = (a, b) => { etat = (Math.imul(etat, 1103515245) + 12345) >>> 0; return a + ((etat >>> 8) % (b - a + 1)); };
    for (let i = 0; i < 80; i++) {
      const o = { etages: de(1, 10), boules: de(0, 60), graine: de(0, 1_000_000), message: 'Noël' };
      try {
        const d = dessin(o);
        verifierEtages(d, o.etages);
        verifierBoules(d, o.boules);
      } catch (e) {
        e.message = `sapin(${j(o)}) : ${e.message}\nPour rejouer : SEED=${depart} ./scripts/check.sh 24 <ton-login> --native`;
        throw e;
      }
    }
  },
};

const noms = Object.keys(tests);
const CHARGE = 'sapin.mjs exporte une fonction sapin()';

if (process.argv[3] !== undefined) { // child: one test, its verdict goes to fd 3
  const dire = (probleme) => { writeFileSync(3, probleme ?? ''); process.exit(probleme === undefined ? 0 : 1); };
  try {
    ({ sapin } = await import(pathToFileURL(fichier).href));
    verifie(typeof sapin === 'function', 'pas de « export function sapin » dans sapin.mjs');
    if (process.argv[3] !== 'charge') tests[noms[Number(process.argv[3])]]();
    dire();
  } catch (e) {
    const ou = e instanceof Echec ? '' : /sapin\.mjs:(\d+)/.exec(e?.stack ?? '')?.[1];
    dire(e instanceof Echec ? e.message : `${e?.name} : ${e?.message}${ou ? ` (sapin.mjs, ligne ${ou})` : ''}`);
  }
}

const bilan = { pass: 0, fail: 0, skipped: 0 };
function juger(nom, argument) {
  const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url), process.argv[2], argument], { stdio: ['ignore', 'ignore', 'ignore', 'pipe'], timeout: 10_000, killSignal: 'SIGKILL' });
  const ok = r.status === 0;
  bilan[ok ? 'pass' : 'fail']++;
  console.log(`${ok ? '✔' : '✖'} ${nom}`);
  if (!ok) {
    const message = r.error?.code === 'ETIMEDOUT' ? 'pas fini en 10 s : une boucle qui cherche une place libre pour une boule, sans jamais en trouver ?' : r.output?.[3]?.toString() || 'sapin.mjs ne se charge pas : erreur de syntaxe ?';
    for (const l of message.split('\n')) console.log(`  ${l}`);
  }
  return ok;
}
let charge = existsSync(fichier);
if (charge) charge = juger(CHARGE, 'charge');
else { bilan.fail++; console.log(`✖ ${CHARGE}\n  fichier sapin.mjs introuvable`); }
noms.forEach((nom, i) => {
  if (charge) juger(nom, String(i));
  else { bilan.skipped++; console.log(`﹣ ${nom} # SKIP sapin.mjs ne se charge pas`); }
});
console.log(`ℹ tests ${noms.length + 1}`);
for (const [k, v] of Object.entries(bilan)) console.log(`ℹ ${k} ${v}`);
process.exit(bilan.fail + bilan.skipped > 0 ? 1 : 0);
