// Day 13 tests: the participant writes lutin.test.mjs, the tests of lutin.mjs. Those tests must pass on the
// real module and fail on each mutant: a copy of the module with one small, realistic bug.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const MODULE = readFileSync(new URL('./lutin.mjs', import.meta.url), 'utf8');
const ALLOWED = new Set(['node:test', 'node:assert', 'node:assert/strict', './lutin.mjs']);

// [what a good test checks, the line in lutin.mjs, the buggy version]
const MUTANTS = [
  ['1 kg pile coûte 2 €', 'if (poids <= 1) return 2;', 'if (poids < 1) return 2;'],
  ['5 kg pile coûte 5 €', 'if (poids <= 5) return 5;', 'if (poids < 5) return 5;'],
  ['au-delà de 5 kg, le kilo entamé compte (5,5 kg → 9 €)', 'return Math.ceil(poids) * 1.5;', 'return Math.floor(poids) * 1.5;'],
  ['0 kg lève une RangeError', '|| poids <= 0) {', '|| poids < 0) {'],
  ['un poids invalide lève une RangeError, pas une simple Error', 'throw new RangeError(', 'throw new Error('],
  ['NaN et Infinity lèvent une RangeError', "typeof poids !== 'number' || !Number.isFinite(poids) ||", "typeof poids !== 'number' ||"],
  ['un poids en texte (« 3 ») lève une RangeError', "typeof poids !== 'number' || !Number.isFinite(poids) ||", '!isFinite(poids) ||'],
  ['autant de bonnes actions que de bêtises, c\'est sage', 'return bonnesActions >= betises;', 'return bonnesActions > betises;'],
  ['trierLettres ne modifie pas le tableau reçu', 'return [...lettres].sort(', 'return lettres.sort('],
  ['dans une même ville, les lettres sont triées par prénom', " || a.prenom.localeCompare(b.prenom, 'fr')", ''],
  ['les accents : Écosse se range avant Finlande', "a.ville.localeCompare(b.ville, 'fr')", '(a.ville > b.ville) - (a.ville < b.ville)'],
  ['« Vélo » et « vélo » sont le même cadeau', 'const nom = cadeau.trim().toLowerCase();', 'const nom = cadeau.trim();'],
  ['« luge » et « luge  » sont le même cadeau', 'const nom = cadeau.trim().toLowerCase();', 'const nom = cadeau.toLowerCase();'],
];

const solution = resolve(process.argv[2] ?? '');
const work = mkdtempSync(join(tmpdir(), 'day13-'));
let passed = 0, failed = 0, skipped = 0;

function report(name, error) {
  if (error === undefined) {
    passed++;
    console.log(`✔ ${name}`);
  } else {
    failed++;
    console.log(`✖ ${name}`);
    for (const line of String(error).split('\n')) console.log(`  ${line}`);
  }
}

function skip(name, why) {
  skipped++;
  console.log(`﹣ ${name} # SKIP ${why}`);
}

// Runs the participant's tests against `source` as lutin.mjs, in a fresh directory.
function runTests(source, label) {
  const dir = join(work, label);
  cpSync(join(solution, 'lutin.test.mjs'), join(dir, 'lutin.test.mjs'));
  writeFileSync(join(dir, 'lutin.mjs'), source);
  writeFileSync(join(dir, 'package.json'), '{"type": "module"}\n');
  const r = spawnSync(process.execPath, ['--test', '--test-reporter=spec', 'lutin.test.mjs'], {
    cwd: dir, encoding: 'utf8', timeout: 20_000,
    env: { PATH: process.env.PATH ?? '', HOME: dir, NO_COLOR: '1', FORCE_COLOR: '0' },
  });
  const output = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  const count = (key) => Number(output.match(new RegExp(`ℹ ${key} (\\d+)`))?.[1] ?? 0);
  return { code: r.status, timedOut: r.error?.code === 'ETIMEDOUT', output, tests: count('tests'), pass: count('pass') };
}

function tail(output, lines = 25) {
  return output.trim().split('\n').slice(-lines).map((l) => `    ${l}`).join('\n');
}

let source = null;
const loadName = 'lutin.test.mjs passe sur le vrai module';
try {
  if (!existsSync(join(solution, 'lutin.test.mjs'))) throw new Error(`fichier lutin.test.mjs introuvable dans ${solution}.`);
  source = readFileSync(join(solution, 'lutin.test.mjs'), 'utf8');
  const r = runTests(MODULE, 'vrai-module');
  if (r.timedOut) throw new Error('tes tests tournent encore après 20 s.');
  if (r.code !== 0) throw new Error(`tes tests échouent sur le vrai module, qui respecte pourtant ses règles : un test attend autre chose.\n${tail(r.output)}`);
  if (r.tests === 0) throw new Error('aucun test trouvé : écris-les avec test() (ou describe/it) de node:test.');
  report(loadName);
} catch (err) {
  report(loadName, err.message);
  source = null;
}

const importsName = 'lutin.test.mjs n\'importe que node:test, node:assert et ./lutin.mjs';
if (source === null) {
  skip(importsName, 'lutin.test.mjs ne passe pas sur le vrai module');
} else {
  const problems = [];
  const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  for (const m of code.matchAll(/\bfrom\s*(['"])([^'"]+)\1|\bimport\s*(['"])([^'"]+)\3/g)) {
    const spec = m[2] ?? m[4];
    if (!ALLOWED.has(spec)) problems.push(`import de « ${spec} »`);
  }
  if (/\bimport\s*\(/.test(code)) problems.push('import() dynamique');
  if (/\brequire\s*\(/.test(code)) problems.push('require()');
  if (/\bprocess\b/.test(code)) problems.push('process');
  if (problems.length) {
    report(importsName, `Un test vérifie ce que fait le module, pas son code source. Retire :\n${problems.map((p) => `- ${p}`).join('\n')}`);
  } else {
    report(importsName);
  }
}

MUTANTS.forEach(([what, line, bug], i) => {
  const name = `attrape le bug : ${what}`;
  if (source === null) {
    skip(name, 'lutin.test.mjs ne passe pas sur le vrai module');
    return;
  }
  if (MODULE.split(line).length !== 2) throw new Error(`mutant ${i + 1}: « ${line} » must appear exactly once`);
  const r = runTests(MODULE.replace(line, bug), `mutant-${i + 1}`);
  if (r.code !== 0) {
    report(name);
    return;
  }
  const before = MODULE.split('\n').find((l) => l.includes(line)).trim();
  const after = MODULE.replace(line, bug).split('\n').find((l, k) => l !== MODULE.split('\n')[k]).trim();
  report(name, `Tous tes tests passent encore sur ce module bogué. Il manque un test qui vérifie que ${what}.\n` +
    `Le bug, dans lutin.mjs :\n    - ${before}\n    + ${after}`);
});

rmSync(work, { recursive: true, force: true });
console.log(`ℹ tests ${2 + MUTANTS.length}`);
console.log(`ℹ pass ${passed}`);
console.log(`ℹ fail ${failed}`);
console.log(`ℹ skipped ${skipped}`);
process.exitCode = failed || skipped ? 1 : 0;
