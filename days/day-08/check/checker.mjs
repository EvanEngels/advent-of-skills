// Day 8 tests: type-check the participant's commande.ts, check its types with small TypeScript
// files (check/types/), then run lireCommande() against the reference rules.
//
//   node checker.mjs <solution-dir> <work-dir> <tsc>
//   node checker.mjs --runtime <compiled commande.js> <seed>   (internal: the runtime tests, in a child)
//
// The random orders change on every run (SEED=<n> replays a run).
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { deepStrictEqual } from 'node:assert'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const RUNTIME_TIME_LIMIT_MS = 20_000

// ---------- the reference rules ----------

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)
const isText = (v) => typeof v === 'string' && v.length > 0
const isCount = (v) => Number.isInteger(v) && v >= 1 && v <= 99

function reference(data) {
  if (!isObject(data)) return { ok: false, paths: null }
  const paths = []
  if (!isText(data.id)) paths.push('id')
  if (!isText(data.enfant)) paths.push('enfant')
  const jouets = []
  if (!Array.isArray(data.jouets) || data.jouets.length === 0) {
    paths.push('jouets')
  } else {
    data.jouets.forEach((j, i) => {
      if (isObject(j) && isText(j.nom) && isCount(j.quantite)) jouets.push({ nom: j.nom, quantite: j.quantite })
      else paths.push(`jouets[${i}]`)
    })
  }
  let livraison = null
  const l = data.livraison
  if (isObject(l)) {
    if (l.mode === 'traineau' && isText(l.adresse)) livraison = { mode: 'traineau', adresse: l.adresse }
    if (l.mode === 'cheminee' && isText(l.adresse) && Number.isInteger(l.etage) && l.etage >= 0) {
      livraison = { mode: 'cheminee', adresse: l.adresse, etage: l.etage }
    }
    if (l.mode === 'retrait' && (l.atelier === 'nord' || l.atelier === 'sud')) livraison = { mode: 'retrait', atelier: l.atelier }
  }
  if (livraison === null) paths.push('livraison')
  if (paths.length > 0) return { ok: false, paths }
  return { ok: true, valeur: { id: data.id, enfant: data.enfant, jouets, livraison } }
}

// ---------- orders ----------

const NAMES = ['Léa', 'Hugo', 'Inès', 'Noé', 'Chloé', 'Lucas', 'Jade', 'Zoé', 'Adam', 'Éloïse']
const GIFTS = ['lego', 'vélo', 'poupée', 'train électrique', 'livre', 'luge', 'puzzle', 'peluche']
const STREETS = ['1 rue des Sapins', '2 allée des Rennes', '24 place du Houx', '7 chemin des Lutins']

const BASE = {
  id: 'C-1',
  enfant: 'Léa',
  jouets: [{ nom: 'lego', quantite: 2 }, { nom: 'vélo', quantite: 1 }],
  livraison: { mode: 'cheminee', adresse: '1 rue des Sapins', etage: 0 },
}
const clone = (v) => structuredClone(v)

// One invalid field each. `field` groups what can't be broken twice in the same order.
const MUTATIONS = [
  ['id', 'sans id', (c) => { delete c.id }],
  ['id', 'id = 42', (c) => { c.id = 42 }],
  ['id', 'id vide', (c) => { c.id = '' }],
  ['enfant', 'enfant = null', (c) => { c.enfant = null }],
  ['enfant', 'sans enfant', (c) => { delete c.enfant }],
  ['enfant', 'enfant = ["Léa"]', (c) => { c.enfant = ['Léa'] }],
  ['jouets', 'sans jouets', (c) => { delete c.jouets }],
  ['jouets', 'jouets = "lego"', (c) => { c.jouets = 'lego' }],
  ['jouets', 'jouets = []', (c) => { c.jouets = [] }],
  ['jouets', 'jouets = {}', (c) => { c.jouets = {} }],
  ['jouet', 'quantité 0', (c, i) => { c.jouets[i].quantite = 0 }],
  ['jouet', 'quantité 100', (c, i) => { c.jouets[i].quantite = 100 }],
  ['jouet', 'quantité 2.5', (c, i) => { c.jouets[i].quantite = 2.5 }],
  ['jouet', 'quantité "3"', (c, i) => { c.jouets[i].quantite = '3' }],
  ['jouet', 'sans quantité', (c, i) => { delete c.jouets[i].quantite }],
  ['jouet', 'nom vide', (c, i) => { c.jouets[i].nom = '' }],
  ['jouet', 'nom = 7', (c, i) => { c.jouets[i].nom = 7 }],
  ['jouet', 'jouet = null', (c, i) => { c.jouets[i] = null }],
  ['jouet', 'jouet = ["lego", 2]', (c, i) => { c.jouets[i] = ['lego', 2] }],
  ['jouet', 'jouet = "lego"', (c, i) => { c.jouets[i] = 'lego' }],
  ['livraison', 'sans livraison', (c) => { delete c.livraison }],
  ['livraison', 'livraison = null', (c) => { c.livraison = null }],
  ['livraison', 'livraison = []', (c) => { c.livraison = [] }],
  ['livraison', 'mode "avion"', (c) => { c.livraison = { mode: 'avion', adresse: STREETS[0] } }],
  ['livraison', 'sans mode', (c) => { c.livraison = { adresse: STREETS[0] } }],
  ['livraison', 'traîneau sans adresse', (c) => { c.livraison = { mode: 'traineau' } }],
  ['livraison', 'traîneau, adresse vide', (c) => { c.livraison = { mode: 'traineau', adresse: '' } }],
  ['livraison', 'cheminée sans étage', (c) => { c.livraison = { mode: 'cheminee', adresse: STREETS[1] } }],
  ['livraison', 'cheminée, étage -1', (c) => { c.livraison = { mode: 'cheminee', adresse: STREETS[1], etage: -1 } }],
  ['livraison', 'cheminée, étage 1.5', (c) => { c.livraison = { mode: 'cheminee', adresse: STREETS[1], etage: 1.5 } }],
  ['livraison', 'cheminée, étage "2"', (c) => { c.livraison = { mode: 'cheminee', adresse: STREETS[1], etage: '2' } }],
  ['livraison', 'retrait à l\'atelier "est"', (c) => { c.livraison = { mode: 'retrait', atelier: 'est' } }],
  ['livraison', 'retrait sans atelier', (c) => { c.livraison = { mode: 'retrait' } }],
]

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

function randomOrder(rnd, n, extras) {
  const pick = (list) => list[Math.floor(rnd() * list.length)]
  const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1))
  const jouets = Array.from({ length: int(2, 4) }, () => ({ nom: pick(GIFTS), quantite: pick([1, 99, int(1, 99)]) }))
  const mode = pick(['traineau', 'cheminee', 'retrait'])
  const livraison = mode === 'traineau' ? { mode, adresse: pick(STREETS) }
    : mode === 'cheminee' ? { mode, adresse: pick(STREETS), etage: pick([0, int(0, 12)]) }
      : { mode, atelier: pick(['nord', 'sud']) }
  const order = { id: `C-${n}`, enfant: pick(NAMES), jouets, livraison }
  if (extras) {
    order.note = 'a été très sage'
    order.jouets[0].couleur = 'rouge'
    order.livraison.urgent = true
    if (mode === 'traineau') order.livraison.etage = 3
  }
  return order
}

function randomOrders(seed) {
  const rnd = mulberry32(seed)
  const shuffle = (list) => {
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]]
    }
    return list
  }
  const orders = []
  let n = 100
  // Every single mutation once, on a random order.
  for (const [, , mutate] of MUTATIONS) {
    const o = randomOrder(rnd, n++, rnd() < 0.5)
    mutate(o, Math.floor(rnd() * o.jouets.length))
    orders.push(o)
  }
  // Valid orders, with fields that must not be copied.
  for (let k = 0; k < 10; k++) orders.push(randomOrder(rnd, n++, k % 2 === 0))
  // Several broken fields at once.
  for (let k = 0; k < 15; k++) {
    const o = randomOrder(rnd, n++, rnd() < 0.5)
    const used = new Set()
    let applied = 0
    for (const [field, , mutate] of shuffle([...MUTATIONS])) {
      const group = field === 'jouet' ? 'jouets' : field
      if (field === 'jouet' && used.has('jouets-entier')) continue
      if (field === 'jouets' && used.has('jouets')) continue
      if (field !== 'jouet' && used.has(group)) continue
      if (applied >= 2 + (k % 3)) break
      const i = field === 'jouet' ? [...Array(o.jouets.length).keys()].find((x) => !used.has(`jouet-${x}`)) : 0
      if (i === undefined) continue
      mutate(o, i)
      applied++
      used.add(field === 'jouet' ? `jouet-${i}` : group)
      if (field === 'jouet') used.add('jouets')
      if (field === 'jouets') used.add('jouets-entier')
    }
    orders.push(o)
  }
  return shuffle(orders)
}

// ---------- checking one call ----------

const PATH = /^(id|enfant|livraison|jouets\[\d+\]|jouets)(?![\w[])/

function show(v) {
  const text = v === undefined ? 'undefined' : JSON.stringify(v)
  return text.length <= 400 ? text : text.slice(0, 400) + '…'
}

function check(lireCommande, input, label) {
  const want = reference(input)
  const what = `${label}\n  Donnée : ${show(input)}`
  let got
  try {
    got = lireCommande(clone(input))
  } catch (err) {
    throw new Error(`${what}\n  lireCommande a levé une exception : ${err?.message ?? err}. Une donnée invalide se refuse avec { ok: false, erreurs }.`)
  }
  if (!isObject(got) || typeof got.ok !== 'boolean') {
    throw new Error(`${what}\n  lireCommande doit renvoyer { ok: true, valeur } ou { ok: false, erreurs }, elle a renvoyé ${show(got)}.`)
  }
  if (want.ok) {
    if (!got.ok) throw new Error(`${what}\n  Cette commande est valide, elle a été refusée : ${show(got.erreurs)}.`)
    try {
      deepStrictEqual(got.valeur, want.valeur)
    } catch {
      throw new Error(`${what}\n  La valeur n'est pas la bonne (seuls les champs du type Commande sont gardés).\n  Obtenu :  ${show(got.valeur)}\n  Attendu : ${show(want.valeur)}`)
    }
    return
  }
  if (got.ok) throw new Error(`${what}\n  Cette commande est invalide, elle a été acceptée : ${show(got.valeur)}.`)
  if (!Array.isArray(got.erreurs) || got.erreurs.length === 0 || !got.erreurs.every((e) => typeof e === 'string')) {
    throw new Error(`${what}\n  Une commande refusée a une liste d'erreurs non vide (des chaînes), il y a ${show(got.erreurs)}.`)
  }
  if (want.paths === null) {
    if (got.erreurs.length !== 1) throw new Error(`${what}\n  Ce n'est pas un objet : une seule erreur attendue, il y en a ${got.erreurs.length} : ${show(got.erreurs)}.`)
    return
  }
  const paths = got.erreurs.map((e) => e.match(PATH)?.[1] ?? `« ${e} »`)
  const sorted = (list) => [...list].sort()
  try {
    deepStrictEqual(sorted(paths), sorted(want.paths))
  } catch {
    throw new Error(`${what}\n  Les erreurs ne sont pas les bonnes (une par champ invalide, chacune commence par son chemin).\n  Obtenu :  ${show(got.erreurs)}\n  Attendu : une erreur pour ${want.paths.join(', ')}`)
  }
}

// ---------- runtime tests (child process) ----------

const RUNTIME_TESTS = [
  ['une commande valide est acceptée, sans les champs en trop', (f) => {
    const cases = [
      [BASE, 'cheminée, étage 0'],
      [{ ...clone(BASE), livraison: { mode: 'traineau', adresse: '2 allée des Rennes' } }, 'traîneau'],
      [{ ...clone(BASE), livraison: { mode: 'retrait', atelier: 'nord' } }, 'retrait à l\'atelier nord'],
      [{ ...clone(BASE), jouets: [{ nom: 'luge', quantite: 99 }] }, 'un seul jouet, quantité 99'],
      [{ ...clone(BASE), note: 'a été très sage' }, 'un champ en trop dans la commande'],
      [{ ...clone(BASE), jouets: [{ nom: 'lego', quantite: 1, couleur: 'rouge' }] }, 'un champ en trop dans un jouet'],
      [{ ...clone(BASE), livraison: { mode: 'traineau', adresse: '7 chemin des Lutins', etage: 2, urgent: true } }, 'des champs en trop dans la livraison'],
    ]
    for (const [input, label] of cases) check(f, input, label)
  }],
  ['chaque champ invalide est refusé, avec son chemin', (f) => {
    for (const [, label, mutate] of MUTATIONS) {
      const input = clone(BASE)
      mutate(input, 1)
      check(f, input, label)
    }
  }],
  ['toutes les erreurs d\'un coup, et les données qui ne sont pas des objets', (f) => {
    check(f, {}, 'un objet vide')
    check(f, { id: 7, enfant: '', jouets: [], livraison: { mode: 'avion' } }, 'tous les champs invalides')
    check(f, { ...clone(BASE), id: '', jouets: [{ nom: 'lego', quantite: 1 }, null, { nom: '', quantite: 3 }] }, 'id vide et deux jouets invalides')
    for (const input of [null, undefined, 42, 'commande', true, [], [BASE]]) check(f, input, 'pas un objet')
  }],
  ['commandes aléatoires', (f, seed) => {
    const orders = randomOrders(seed)
    orders.forEach((input, i) => {
      try {
        check(f, input, `commande aléatoire n°${i + 1}/${orders.length}`)
      } catch (err) {
        throw new Error(`${err.message}\n  (graine ${seed} : SEED=${seed} ./scripts/check.sh 8 <ton-login> --native rejoue ces commandes)`)
      }
    })
  }],
]
RUNTIME_TESTS[3][0] = `${randomOrders(0).length} ${RUNTIME_TESTS[3][0]}`

async function runtimeChild(compiled, seed) {
  const results = []
  // What the participant's code prints would mix with the JSON report.
  const write = process.stdout.write.bind(process.stdout)
  for (const k of ['log', 'info', 'debug', 'warn', 'error']) console[k] = () => {}
  process.stdout.write = () => true
  let f
  try {
    const mod = await import(pathToFileURL(compiled).href)
    f = mod.lireCommande
    if (typeof f !== 'function') throw new Error('commande.ts n\'exporte pas de fonction lireCommande.')
  } catch (err) {
    const message = err?.message ?? String(err)
    for (const [name] of RUNTIME_TESTS) results.push({ name, error: message })
    write(JSON.stringify(results))
    return
  }
  for (const [name, fn] of RUNTIME_TESTS) {
    try {
      fn(f, seed)
      results.push({ name, error: null })
    } catch (err) {
      results.push({ name, error: err?.message ?? String(err) })
    }
  }
  write(JSON.stringify(results))
}

// ---------- type-level tests ----------

function tsc(tscPath, work, files, extra = []) {
  const args = ['--strict', '--target', 'es2022', '--module', 'nodenext', '--skipLibCheck', '--pretty', 'false', ...extra, ...files]
  const p = spawnSync(tscPath, args, { cwd: work, encoding: 'utf8', timeout: 60_000 })
  return { code: p.status, out: `${p.stdout ?? ''}${p.stderr ?? ''}`.trim() }
}

function explainTypeErrors(out, file, source) {
  const lines = source.split('\n')
  const messages = []
  for (const raw of out.split('\n')) {
    const m = raw.match(/^(?:.*[\\/])?([\w.-]+\.ts)\((\d+),\d+\): error (TS\d+): (.*)$/)
    if (!m) continue
    const [, name, lineNo, code, msg] = m
    if (name === 'commande.ts') {
      messages.push(`commande.ts, ligne ${lineNo} : ${msg}`)
      continue
    }
    if (name !== file) continue
    const at = Number(lineNo) - 1
    if (code === 'TS2578') {
      const rule = (lines[at] ?? '').replace(/^\s*\/\/ @ts-expect-error\s*/, '')
      messages.push(`ton type accepte ce qu'il devrait refuser : ${rule}\n      ${(lines[at + 1] ?? '').trim()}`)
    } else {
      messages.push(`ton type refuse ce qu'il devrait accepter :\n      ${(lines[at] ?? '').trim()}\n    ${msg}`)
    }
  }
  return messages.length ? messages.join('\n') : out
}

// The source must not escape the type checker.
function scanSource(source) {
  const problems = []
  const directive = source.match(/@ts-(ignore|expect-error|nocheck)/)
  if (directive) problems.push(`\`${directive[0]}\` fait taire le compilateur`)
  let code = ''
  for (let i = 0; i < source.length;) {
    const two = source.slice(i, i + 2)
    if (two === '//') { while (i < source.length && source[i] !== '\n') i++; continue }
    if (two === '/*') { const end = source.indexOf('*/', i + 2); i = end < 0 ? source.length : end + 2; code += ' '; continue }
    const q = source[i]
    if (q === '\'' || q === '"' || q === '`') {
      i++
      while (i < source.length && source[i] !== q) i += source[i] === '\\' ? 2 : 1
      i++
      code += '""'
      continue
    }
    code += source[i++]
  }
  if (/\bany\b/.test(code)) problems.push('le type `any` désactive la vérification des types : utilise `unknown`')
  if (/\bas\b(?!\s+const\b)/.test(code)) problems.push('`as` affirme un type sans le vérifier : vérifie la donnée, puis construis la valeur')
  return problems
}

const TYPE_TESTS = [
  ['Jouet et Commande : les bons champs, avec les bons types', 'jouet-commande.ts'],
  ['Livraison : une union discriminée par le mode', 'livraison.ts'],
  ['Resultat<T> : ok avec une valeur, ou des erreurs, jamais les deux', 'resultat.ts'],
]

// ---------- main ----------

async function main() {
  if (process.argv[2] === '--runtime') return runtimeChild(process.argv[3], Number(process.argv[4]))

  const [solution, work, tscPath] = process.argv.slice(2)
  if (!solution || !work || !tscPath) {
    console.error('Usage: node checker.mjs <solution-dir> <work-dir> <tsc>')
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
  const skip = (name, why) => {
    skipped++
    console.log(`﹣ ${name} # SKIP ${why}`)
  }

  const src = join(work, 'src')
  mkdirSync(src, { recursive: true })
  writeFileSync(join(work, 'package.json'), '{ "type": "module" }\n')
  const source = existsSync(join(solution, 'commande.ts')) ? readFileSync(join(solution, 'commande.ts'), 'utf8') : null

  const COMPILE = 'commande.ts compile en mode strict'
  let compiled = false
  if (source === null) {
    report(COMPILE, 'fichier commande.ts introuvable.')
  } else {
    writeFileSync(join(src, 'commande.ts'), source)
    const r = tsc(tscPath, work, ['src/commande.ts'], ['--rootDir', 'src', '--outDir', 'out', '--noEmitOnError'])
    compiled = r.code === 0
    report(COMPILE, compiled ? null : `tsc refuse commande.ts :\n${explainTypeErrors(r.out, 'commande.ts', source)}`)
  }

  const SCAN = 'pas de any, pas de as, pas de @ts-ignore'
  if (!compiled) skip(SCAN, 'commande.ts ne compile pas')
  else {
    const problems = scanSource(source)
    report(SCAN, problems.length ? `commande.ts : ${problems.join(' ; ')}.` : null)
  }

  for (const [name, file] of TYPE_TESTS) {
    if (!compiled) { skip(name, 'commande.ts ne compile pas'); continue }
    copyFileSync(join(HERE, 'types', file), join(src, file))
    const r = tsc(tscPath, work, [`src/${file}`], ['--noEmit'])
    report(name, r.code === 0 ? null : explainTypeErrors(r.out, file, readFileSync(join(src, file), 'utf8')))
  }

  if (!compiled) {
    for (const [name] of RUNTIME_TESTS) skip(name, 'commande.ts ne compile pas')
  } else {
    const p = spawnSync(process.execPath, [fileURLToPath(import.meta.url), '--runtime', join(work, 'out', 'commande.js'), String(seed)],
      { cwd: work, encoding: 'utf8', timeout: RUNTIME_TIME_LIMIT_MS, maxBuffer: 16 * 1024 * 1024 })
    let results = null
    try { results = JSON.parse(p.stdout) } catch { /* reported below */ }
    if (!Array.isArray(results)) {
      const why = p.error?.code === 'ETIMEDOUT' ? `les appels à lireCommande ont dépassé ${RUNTIME_TIME_LIMIT_MS / 1000} s (boucle infinie ?).`
        : `l'exécution de commande.js a échoué :\n${(p.stderr || '').trim().split('\n').slice(0, 8).join('\n')}`
      for (const [name] of RUNTIME_TESTS) report(name, why)
    } else {
      for (const { name, error } of results) report(name, error)
    }
  }

  console.log(`ℹ tests ${2 + TYPE_TESTS.length + RUNTIME_TESTS.length}`)
  console.log(`ℹ pass ${passed}`)
  console.log(`ℹ fail ${failed}`)
  console.log(`ℹ skipped ${skipped}`)
  process.exit(failed || skipped ? 1 : 0)
}

await main()
