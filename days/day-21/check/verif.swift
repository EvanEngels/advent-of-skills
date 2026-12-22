// Day 21 tests. `verif --liste` prints the names, `verif <n>` runs one of them in this process.
import Foundation

struct Echec: Error { let texte: String; init(_ t: String) { texte = t } }

func montre<T>(_ x: T) -> String { let s = "\(x)"; return s.count > 300 ? s.prefix(300) + " …" : s }
func egal<T: Equatable>(_ quoi: String, _ obtenu: T, _ voulu: T) throws {
    if obtenu != voulu { throw Echec("\(quoi)\n  obtenu  : \(montre(obtenu))\n  attendu : \(montre(voulu))") }
}

/// Dictionaries, reported by their first differing step.
func egalParNom(_ quoi: String, _ obtenu: [String: Int], _ voulu: [String: Int]) throws {
    for nom in Set(obtenu.keys).union(voulu.keys).sorted() where obtenu[nom] != voulu[nom] {
        throw Echec("\(quoi)[\"\(nom)\"]\n  obtenu  : \(obtenu[nom].map(String.init) ?? "absent")\n  attendu : \(voulu[nom].map(String.init) ?? "absent")")
    }
}

func erreur(_ etapes: [Etape]) throws -> ErreurPlan {
    do { _ = try Plan(etapes) } catch let e as ErreurPlan { return e }
    throw Echec("Plan(…) accepte un plan impossible : \(decrire(etapes))")
}

func decrire(_ etapes: [Etape]) -> String {
    etapes.prefix(12).map { "\($0.nom)(\($0.duree))\($0.apres.isEmpty ? "" : " après " + $0.apres.joined(separator: "+"))" }.joined(separator: ", ")
}

func verifierCycle(_ etapes: [Etape]) throws {
    guard case .cycle(let c) = try erreur(etapes) else { throw Echec("il fallait une erreur .cycle : \(decrire(etapes))") }
    let parNom = Dictionary(uniqueKeysWithValues: etapes.map { ($0.nom, $0) })
    if c.isEmpty || Set(c).count != c.count { throw Echec("cycle(\(montre(c))) : chaque étape du cycle doit y être une seule fois") }
    for (i, nom) in c.enumerated() {
        let suivante = c[(i + 1) % c.count]
        guard let e = parNom[nom], e.apres.contains(suivante) else {
            throw Echec("cycle(\(montre(c))) : « \(nom) » n'attend pas « \(suivante) »\n  dans \(decrire(etapes))")
        }
    }
}

func verifierChemin(_ plan: Plan, _ etapes: [Etape], _ duree: Int) throws {
    let c = plan.cheminCritique()
    let parNom = Dictionary(uniqueKeysWithValues: etapes.map { ($0.nom, $0) })
    var total = 0
    for (i, nom) in c.enumerated() {
        guard let e = parNom[nom] else { throw Echec("cheminCritique() contient « \(nom) », qui n'existe pas") }
        if i > 0, !e.apres.contains(c[i - 1]) { throw Echec("cheminCritique() = \(montre(c)) : « \(nom) » n'attend pas « \(c[i - 1]) »") }
        total += e.duree
    }
    if total != duree { throw Echec("cheminCritique() = \(montre(c)) dure \(total) min, alors que le plan dure \(duree) min") }
}

let jouet = [
    Etape("peindre", duree: 30, apres: ["assembler"]), Etape("assembler", duree: 20, apres: ["scier", "dessiner"]),
    Etape("scier", duree: 45), Etape("dessiner", duree: 15), Etape("emballer", duree: 5, apres: ["peindre"]),
]

func ordre() throws {
    try egal("ordre()", try Plan(jouet).ordre(), ["dessiner", "scier", "assembler", "peindre", "emballer"])
    // "a" only becomes available after "z": a plain sort by name, or by level, gets it wrong.
    let piege = [Etape("a", duree: 1, apres: ["y"]), Etape("y", duree: 1), Etape("z", duree: 1), Etape("b", duree: 1, apres: ["a"])]
    try egal("ordre() de \(decrire(piege))", try Plan(piege).ordre(), ["y", "a", "b", "z"])
}

func durees() throws {
    let p = try Plan(jouet)
    try egal("duree()", p.duree(), 100)
    try egalParNom("debuts()", p.debuts(), ["dessiner": 0, "scier": 0, "assembler": 45, "peindre": 65, "emballer": 95])
    try egal("duree() de deux étapes indépendantes de 10 et 25 min", try Plan([Etape("a", duree: 10), Etape("b", duree: 25)]).duree(), 25)
}

func critique() throws {
    let p = try Plan(jouet)
    try egal("cheminCritique()", p.cheminCritique(), ["scier", "assembler", "peindre", "emballer"])
    try egalParNom("marges()", p.marges(), ["dessiner": 30, "scier": 0, "assembler": 0, "peindre": 0, "emballer": 0])
    let q = try Plan([Etape("long", duree: 60), Etape("a", duree: 10), Etape("b", duree: 20, apres: ["a"])])
    try egalParNom("marges() de long(60), a(10), b(20) après a", q.marges(), ["long": 0, "a": 30, "b": 30])
}

func bords() throws {
    let vide = try Plan([])
    try egal("ordre() d'un plan vide", vide.ordre(), [])
    try egal("duree() d'un plan vide", vide.duree(), 0)
    try egal("cheminCritique() d'un plan vide", vide.cheminCritique(), [])
    try egalParNom("marges() d'un plan vide", vide.marges(), [:])
    let p = try Plan([Etape("b", duree: 2, apres: ["a", "a"]), Etape("a", duree: 3)])
    try egal("ordre(), quand b attend deux fois a", p.ordre(), ["a", "b"])
    try egal("duree(), quand b attend deux fois a", p.duree(), 5)
}

func invalides() throws {
    try egal("deux étapes « scier »", try erreur([Etape("scier", duree: 1), Etape("b", duree: 1), Etape("scier", duree: 2)]), .doublon("scier"))
    try egal("une étape attend « vernir », qui n'existe pas", try erreur([Etape("a", duree: 1), Etape("b", duree: 1, apres: ["a", "vernir"])]), .inconnue(etape: "b", attend: "vernir"))
    try egal("un doublon ET une étape inconnue : le doublon passe d'abord", try erreur([Etape("a", duree: 1, apres: ["x"]), Etape("a", duree: 1)]), .doublon("a"))
}

func cycles() throws {
    try verifierCycle([Etape("a", duree: 1, apres: ["a"])])
    try verifierCycle([Etape("a", duree: 1, apres: ["b"]), Etape("b", duree: 1, apres: ["a"])])
    // Steps before and after the cycle are not part of it.
    try verifierCycle([Etape("a", duree: 1), Etape("b", duree: 1, apres: ["a", "d"]), Etape("c", duree: 1, apres: ["b"]),
                       Etape("d", duree: 1, apres: ["c"]), Etape("e", duree: 1, apres: ["d"]), Etape("f", duree: 1, apres: ["e"])])
}

struct Hasard: RandomNumberGenerator { // SplitMix64
    var etat: UInt64
    mutating func next() -> UInt64 {
        etat &+= 0x9E3779B97F4A7C15
        var z = etat
        z = (z ^ (z >> 30)) &* 0xBF58476D1CE4E5B9
        z = (z ^ (z >> 27)) &* 0x94D049BB133111EB
        return z ^ (z >> 31)
    }
}

func hasard() throws {
    let graine = ProcessInfo.processInfo.environment["SEED"].flatMap(UInt64.init) ?? UInt64.random(in: 1...999_999)
    var h = Hasard(etat: graine)
    do {
        for tour in 0..<300 {
            let n = Int.random(in: 1...9, using: &h)
            let noms = "abcdefghi".prefix(n).map(String.init).shuffled(using: &h)
            var etapes = noms.enumerated().map { i, nom in
                Etape(nom, duree: Int.random(in: 0...6, using: &h), apres: noms[..<i].filter { _ in Int.random(in: 0..<3, using: &h) == 0 })
            }
            if tour % 5 == 4 { // close a loop: the first step now waits for one that (maybe through others) waits for it
                let k = Int.random(in: 0..<n, using: &h)
                etapes[0] = Etape(noms[0], duree: 1, apres: [noms[k]])
                if k > 0 { etapes[k] = Etape(noms[k], duree: 1, apres: etapes[k].apres + [noms[0]]) }
                try verifierCycle(etapes.shuffled(using: &h))
                continue
            }
            let melange = etapes.shuffled(using: &h)
            let p = try Plan(melange)
            var faites: [String] = []
            while faites.count < n {
                faites.append(melange.filter { e in !faites.contains(e.nom) && e.apres.allSatisfy(faites.contains) }.map(\.nom).min()!)
            }
            try egal("ordre() de \(decrire(melange))", p.ordre(), faites)
            func fins(_ allonge: String? = nil, _ de: Int = 0) -> [String: Int] {
                var f: [String: Int] = [:]
                for e in etapes { f[e.nom] = (e.apres.map { f[$0]! }.max() ?? 0) + e.duree + (e.nom == allonge ? de : 0) }
                return f
            }
            let f = fins(), total = f.values.max()!
            try egal("duree() de \(decrire(melange))", p.duree(), total)
            try egalParNom("debuts() de \(decrire(melange))\n  ", p.debuts(), Dictionary(uniqueKeysWithValues: etapes.map { ($0.nom, f[$0.nom]! - $0.duree) }))
            try egalParNom("marges() de \(decrire(melange))\n  ", p.marges(), Dictionary(uniqueKeysWithValues: noms.map { nom in
                (nom, (0...).first { fins(nom, $0 + 1).values.max()! > total }!)
            }))
            try verifierChemin(p, etapes, total)
        }
    } catch let e as Echec {
        throw Echec("\(e.texte)\nPour rejouer : SEED=\(graine) ./scripts/check.sh 21 <ton-login> --native")
    }
}

func chaine() throws {
    let n = 200_000
    let etapes = (0..<n).map { Etape("e\(1_000_000 + $0)", duree: 1, apres: $0 + 1 < n ? ["e\(1_000_001 + $0)"] : []) }
    let p = try Plan(etapes)
    try egal("duree() de \(n) étapes à la suite", p.duree(), n)
    try egal("ordre().first", p.ordre().first, "e\(1_000_000 + n - 1)")
    try egal("cheminCritique().count", p.cheminCritique().count, n)
    try egal("marges() : la plus grande", p.marges().values.max(), 0)
    var boucle = etapes
    boucle[n - 1] = Etape(etapes[n - 1].nom, duree: 1, apres: [etapes[0].nom])
    guard case .cycle(let c) = try erreur(boucle), c.count == n else { throw Echec("un cycle de \(n) étapes n'est pas bien trouvé") }
}

func large() throws {
    let n = 200_000, prefixe = "decorer-la-boule-" // too long for Swift's inline strings
    let etapes = (0..<n).map { Etape("\(prefixe)\(1_000_000 + ($0 * 7919) % n)", duree: $0 % 60, apres: []) } + [Etape("fin", duree: 1, apres: (0..<n).map { "\(prefixe)\(1_000_000 + $0)" })]
    let p = try Plan(etapes)
    let o = p.ordre()
    try egal("ordre() de \(n) étapes prêtes en même temps", o, (0..<n).map { "\(prefixe)\(1_000_000 + $0)" } + ["fin"])
    try egal("duree()", p.duree(), 60)
}

let tests: [(String, () throws -> Void)] = [
    ("ordre : le plus petit nom parmi les étapes prêtes", ordre),
    ("duree et debuts : tout ce qui peut se faire en même temps", durees),
    ("cheminCritique et marges", critique),
    ("plan vide, et étape attendue deux fois", bords),
    ("erreurs : doublon et étape inconnue", invalides),
    ("erreurs : un cycle, et seulement le cycle", cycles),
    ("300 plans aléatoires", hasard),
    ("200 000 étapes à la suite", chaine),
    ("200 000 étapes prêtes en même temps", large),
]

if CommandLine.arguments[1] == "--liste" {
    tests.forEach { print($0.0) }
    exit(0)
}
let (nom, test) = tests[Int(CommandLine.arguments[1])!]
// The report goes to a copy of stdout; what the participant prints is dropped.
let sortie = FileHandle(fileDescriptor: dup(1))
_ = dup2(open("/dev/null", O_WRONLY), 1)
func finir(_ probleme: String?) -> Never {
    let lignes = ["\(probleme == nil ? "✔" : "✖") \(nom)"] + (probleme?.split(separator: "\n").map { "  \($0)" } ?? [])
    sortie.write(Data((lignes.joined(separator: "\n") + "\n").utf8))
    exit(probleme == nil ? 0 : 1)
}
DispatchQueue.global().asyncAfter(deadline: .now() + 15) { finir("pas fini en 15 s : ton algorithme est trop lent, ou tourne en rond") }
do { try test(); finir(nil) } catch let e as Echec { finir(e.texte) } catch { finir("erreur inattendue : \(error)") }
