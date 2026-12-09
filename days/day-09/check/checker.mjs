// Day 9 tests: load the participant's regex.mjs and compare each regular expression with the
// reference on fixed strings (one rule each) and on random strings (SEED=<n> replays a run).
//
//   node checker.mjs <solution-dir>
//   node checker.mjs --child <regex.mjs> <seed>   (internal: the tests, in a child with a time limit)
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const TIME_LIMIT_MS = 20_000
const RANDOM_PER_REGEX = 300

// ---------- the reference ----------

const REF = {
  CODE_POSTAL: /^(?!00)\d{5}$/,
  HEURE: /^([01]\d|2[0-3]):[0-5]\d$/,
  PLAQUE: /^[A-HJ-NP-TV-Z]{2}-\d{3}-[A-HJ-NP-TV-Z]{2}$/,
  COULEUR: /^#([0-9a-f]{3}|[0-9a-f]{6})$/i,
  DATE: /^(?<jour>0[1-9]|[12]\d|3[01])\/(?<mois>0[1-9]|1[0-2])\/(?<annee>\d{4})$/,
  HASHTAG: /#[\p{L}\d_]+/gu,
}

// ---------- fixed cases: [string, expected] ----------

const FIXED = {
  CODE_POSTAL: [
    ['75001', true], ['13008', true], ['01000', true], ['97400', true], ['20000', true],
    ['00123', false], ['7500', false], ['750012', false], ['2A004', false], ['75 001', false],
    ['x75001', false], ['75001x', false], [' 75001', false], ['', false], ['ABCDE', false],
  ],
  HEURE: [
    ['00:00', true], ['09:30', true], ['12:05', true], ['19:59', true], ['23:59', true],
    ['24:00', false], ['29:15', false], ['23:60', false], ['9:30', false], ['09:3', false],
    ['09h30', false], ['0930', false], ['à 09:30', false], ['09:30 ', false], ['12:75', false],
  ],
  PLAQUE: [
    ['AB-123-CD', true], ['ZZ-999-ZZ', true], ['FG-007-HJ', true], ['KM-450-PT', true],
    ['IB-123-CD', false], ['AB-123-CO', false], ['UA-123-BB', false], ['ab-123-cd', false],
    ['AB123CD', false], ['AB 123 CD', false], ['AB-12-CD', false], ['AB-1234-CD', false],
    ['ABC-123-CD', false], ['AB-123-CD-', false], ['XAB-123-CD', false],
  ],
  COULEUR: [
    ['#fff', true], ['#FFF', true], ['#c0ffee', true], ['#C0FFEE', true], ['#1a2B3c', true], ['#000000', true],
    ['fff', false], ['#ffff', false], ['#fffff', false], ['#fffffff', false], ['#ggg', false],
    ['#12345g', false], ['#ff 000', false], ['x#fff', false], ['#fffx', false], ['ffffff', false],
  ],
  DATE: [
    ['24/12/2026', true], ['01/01/2000', true], ['31/10/1999', true], ['09/09/0009', true], ['30/02/2026', true],
    ['32/12/2026', false], ['00/12/2026', false], ['39/12/2026', false], ['12/13/2026', false], ['12/00/2026', false],
    ['1/12/2026', false], ['01/1/2026', false], ['01/12/26', false], ['01-12-2026', false], ['01/12/20266', false],
    ['le 01/12/2026', false],
  ],
}

const FIXED_TEXTS = [
  'Joyeux #Noël à tous ! #fêtes_2026',
  'C\'est le #1 du classement, devant #Été et #ÉLAN.',
  'Une lettre #naïve, un #œuvre_d_art, et un #sapin🎄 dans la neige.',
  'Pas de hashtag ici, juste un # tout seul et un #🎄.',
  'La recette : https://exemple.fr/biscuits#étape_3 #cuisine',
  '#début au tout début, et #fin.',
  '',
]

// ---------- random strings ----------

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generators(rnd) {
  const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))
  const pick = (s) => s[Math.floor(rnd() * s.length)]
  const many = (s, n) => Array.from({ length: n }, () => pick(s)).join('')
  const DIG = '0123456789'
  const UP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  const OK = 'ABCDEFGHJKLMNPQRSTVWXYZ'
  const HEX = '0123456789abcdefABCDEF'
  const two = (n) => String(n).padStart(2, '0')
  // Each generator cycles through its kinds, so every trap shows up in every run.
  return {
    CODE_POSTAL: [
      () => pick('123456789') + many(DIG, 4),
      () => '0' + pick('123456789') + many(DIG, 3),
      () => '00' + many(DIG, 3),
      () => many(DIG, pick([3, 4, 6, 7])),
      () => pick(['x', ' ', 'A', '-']) + pick('123456789') + many(DIG, 4),
      () => pick('123456789') + many(DIG, 4) + pick(['x', ' ', '0', '\n']),
      () => many(DIG, 2) + pick(UP) + many(DIG, 2),
    ],
    HEURE: [
      () => `${two(int(0, 23))}:${two(int(0, 59))}`,
      () => `${two(int(20, 29))}:${two(int(0, 59))}`,
      () => `${two(int(0, 23))}:${two(int(55, 69))}`,
      () => `${int(0, 9)}:${two(int(0, 59))}`,
      () => `${two(int(0, 23))}${pick(['h', '.', '', ' : '])}${two(int(0, 59))}`,
      () => `${pick(['à ', ' ', 'x'])}${two(int(0, 23))}:${two(int(0, 59))}`,
    ],
    PLAQUE: [
      () => `${many(OK, 2)}-${many(DIG, 3)}-${many(OK, 2)}`,
      () => `${many(OK, 1)}${pick('IOU')}-${many(DIG, 3)}-${many(OK, 2)}`,
      () => `${many(OK, 2)}-${many(DIG, 3)}-${pick('IOU')}${many(OK, 1)}`,
      () => `${many(OK, 2)}-${many(DIG, 3)}-${many(OK, 2)}`.toLowerCase(),
      () => `${many(UP, 2)}${pick(['', ' ', '_'])}${many(DIG, 3)}${pick(['', ' ', '-'])}${many(UP, 2)}`,
      () => `${many(OK, pick([1, 3]))}-${many(DIG, pick([2, 3, 4]))}-${many(OK, pick([2, 3]))}`,
    ],
    COULEUR: [
      () => '#' + many('0123456789abcdef', pick([3, 6])),
      () => '#' + many('0123456789ABCDEF', pick([3, 6])),
      () => '#' + many(HEX, pick([3, 6])),
      () => '#' + many(HEX, pick([1, 2, 4, 5, 7, 8])),
      () => '#' + many(HEX, 2) + pick('gGxz ') + many(HEX, pick([0, 3])),
      () => many(HEX, pick([3, 6])),
      () => pick(['x', ' ']) + '#' + many(HEX, pick([3, 6])),
      () => '#' + many(HEX, pick([3, 6])) + pick(['x', ' ', 'f']),
    ],
    DATE: [
      () => `${two(int(1, 31))}/${two(int(1, 12))}/${many(DIG, 4)}`,
      () => `${two(int(30, 39))}/${two(int(1, 12))}/${many(DIG, 4)}`,
      () => `${two(pick([0, 32, 40]))}/${two(int(1, 12))}/${many(DIG, 4)}`,
      () => `${two(int(1, 31))}/${two(pick([0, 13, 19, 20]))}/${many(DIG, 4)}`,
      () => `${int(1, 9)}/${two(int(1, 12))}/${many(DIG, 4)}`,
      () => `${two(int(1, 31))}${pick(['-', '.', ''])}${two(int(1, 12))}/${many(DIG, 4)}`,
      () => `${two(int(1, 31))}/${two(int(1, 12))}/${many(DIG, pick([2, 3, 5]))}`,
    ],
  }
}

const WORDS = ['neige', 'Noël', 'lutin', 'traîneau', 'été', 'cadeau', 'œuf', 'renne', 'sapin', 'Père', 'ÉTOILE', 'naïf', 'forêt']
const TAGS = ['Noël', 'fêtes_2026', 'Été', 'œuvre', 'naïve', 'ÉLAN', 'sapin', 'lutins', '2026', 'top_10', 'déco', 'ça_va', 'Père_Noël', 'x']

function randomText(rnd) {
  const pick = (s) => s[Math.floor(rnd() * s.length)]
  const parts = []
  // Always at least two hashtags, one with an accent.
  const tags = [pick(['Noël', 'Été', 'œuvre', 'naïve', 'ÉLAN', 'déco', 'ça_va', 'Père_Noël']), pick(TAGS)]
  for (let k = Math.floor(rnd() * 4); k > 0; k--) tags.push(pick(TAGS))
  for (const tag of tags) {
    for (let k = Math.floor(rnd() * 3); k > 0; k--) parts.push(pick(WORDS))
    parts.push(`#${tag}${pick(['', '', '', '!', ',', '🎄', '.', '-fin', '#'])}`)
  }
  parts.push(pick(['', '#', '#🎄', 'C#', 'fin']))
  return parts.join(pick([' ', ' ', '  ', '\n']))
}

// ---------- checking ----------

const show = (s) => JSON.stringify(s)

function isMatch(re, s) {
  re.lastIndex = 0
  const r = re.test(s)
  re.lastIndex = 0
  return r
}

function checkValidator(name, re, s, label = '') {
  const want = isMatch(REF[name], s)
  const got = isMatch(re, s)
  if (got !== want) {
    throw new Error(`${name}.test(${show(s)}) renvoie ${got}, attendu ${want}.${label}`)
  }
}

function dateGroups(re, s) {
  re.lastIndex = 0
  const m = re.exec(s)
  re.lastIndex = 0
  return m ? { jour: m.groups?.jour, mois: m.groups?.mois, annee: m.groups?.annee } : null
}

function checkDate(re, s, label = '') {
  checkValidator('DATE', re, s, label)
  const want = dateGroups(REF.DATE, s)
  if (!want) return
  const got = dateGroups(re, s)
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    throw new Error(`DATE.exec(${show(s)}).groups vaut ${show(got)}, attendu ${show(want)}. ` +
      'Nomme les groupes : (?<jour>…), (?<mois>…), (?<annee>…).' + label)
  }
}

function checkHashtags(re, text, label = '') {
  const want = [...(text.match(REF.HASHTAG) ?? [])]
  const got = [...(text.match(re) ?? [])]
  if (JSON.stringify(got) !== JSON.stringify(want)) {
    throw new Error(`${show(text)}.match(HASHTAG) donne ${show(got)}, attendu ${show(want)}.${label}`)
  }
}

function needRegex(mod, name) {
  const re = mod[name]
  if (!(re instanceof RegExp)) {
    throw new Error(`regex.mjs n'exporte pas ${name}, ou ce n'est pas une expression régulière : export const ${name} = /…/`)
  }
  return re
}

const fixedTest = (name) => (mod) => {
  const re = needRegex(mod, name)
  for (const [s] of FIXED[name]) name === 'DATE' ? checkDate(re, s) : checkValidator(name, re, s)
}

const TESTS = [
  ['CODE_POSTAL : 5 chiffres, sans 00 au début', fixedTest('CODE_POSTAL')],
  ['HEURE : de 00:00 à 23:59', fixedTest('HEURE')],
  ['PLAQUE : AB-123-CD, sans I, O ni U', fixedTest('PLAQUE')],
  ['COULEUR : #RGB ou #RRGGBB, en majuscules ou minuscules', fixedTest('COULEUR')],
  ['DATE : JJ/MM/AAAA, avec les groupes jour, mois et annee', fixedTest('DATE')],
  ['HASHTAG : tous les hashtags d\'un texte, accents compris', (mod) => {
    const re = needRegex(mod, 'HASHTAG')
    for (const text of FIXED_TEXTS) checkHashtags(re, text)
  }],
  [`${RANDOM_PER_REGEX} chaînes aléatoires par expression`, (mod, seed) => {
    const rnd = mulberry32(seed)
    const gens = generators(rnd)
    const replay = `\n(graine ${seed} : SEED=${seed} ./scripts/check.sh 9 <ton-login> --native rejoue ces chaînes)`
    for (const name of Object.keys(gens)) {
      const re = needRegex(mod, name)
      for (let i = 0; i < RANDOM_PER_REGEX; i++) {
        const s = gens[name][i % gens[name].length]()
        name === 'DATE' ? checkDate(re, s, replay) : checkValidator(name, re, s, replay)
      }
    }
    const re = needRegex(mod, 'HASHTAG')
    for (let i = 0; i < RANDOM_PER_REGEX; i++) checkHashtags(re, randomText(rnd), replay)
  }],
]
const LOAD_TEST = 'regex.mjs se charge'

// ---------- child: run the tests with the participant's module ----------

async function child(file, seed) {
  const write = process.stdout.write.bind(process.stdout)
  for (const k of ['log', 'info', 'debug', 'warn', 'error']) console[k] = () => {}
  process.stdout.write = () => true
  const results = []
  let mod
  try {
    mod = await import(pathToFileURL(file).href)
  } catch (err) {
    write(JSON.stringify({ load: `regex.mjs ne se charge pas : ${err?.message ?? err}` }))
    return
  }
  for (const [name, fn] of TESTS) {
    try {
      fn(mod, seed)
      results.push({ name, error: null })
    } catch (err) {
      results.push({ name, error: err?.message ?? String(err) })
    }
  }
  write(JSON.stringify({ load: null, results }))
}

// ---------- main ----------

async function main() {
  if (process.argv[2] === '--child') return child(process.argv[3], Number(process.argv[4]))

  const solution = process.argv[2]
  if (!solution) {
    console.error('Usage: node checker.mjs <solution-dir>')
    process.exit(2)
  }
  const seed = Number(process.env.SEED) || randomBytes(4).readUInt32BE(0)
  let passed = 0
  let failed = 0
  let skipped = 0
  const report = (name, error) => {
    if (error == null) {
      passed++
      console.log(`✔ ${name}`)
    } else {
      failed++
      console.log(`✖ ${name}`)
      for (const line of String(error).split('\n')) console.log(`  ${line}`)
    }
  }

  const file = resolve(join(solution, 'regex.mjs'))
  let out = null
  let loadError = null
  if (!existsSync(file)) {
    loadError = 'fichier regex.mjs introuvable.'
  } else {
    const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--child', file, String(seed)],
      { encoding: 'utf8', timeout: TIME_LIMIT_MS, maxBuffer: 16 * 1024 * 1024 })
    try { out = JSON.parse(p.stdout) } catch { /* below */ }
    if (!out) {
      loadError = p.error?.code === 'ETIMEDOUT'
        ? `les tests ont dépassé ${TIME_LIMIT_MS / 1000} s : une expression régulière qui revient en arrière sans fin ?`
        : `regex.mjs a fait planter les tests :\n${(p.stderr || '').trim().split('\n').slice(0, 6).join('\n')}`
    } else {
      loadError = out.load
    }
  }

  if (loadError) {
    report(LOAD_TEST, loadError)
    for (const [name] of TESTS) {
      skipped++
      console.log(`﹣ ${name} # SKIP regex.mjs ne se charge pas`)
    }
  } else {
    report(LOAD_TEST, null)
    for (const { name, error } of out.results) report(name, error)
  }

  console.log(`ℹ tests ${TESTS.length + 1}`)
  console.log(`ℹ pass ${passed}`)
  console.log(`ℹ fail ${failed}`)
  console.log(`ℹ skipped ${skipped}`)
  process.exit(failed || skipped ? 1 : 0)
}

await main()
