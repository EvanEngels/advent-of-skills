// Pour essayer : swiftc *.swift -o essai && ./essai
let plan = try Plan([
    Etape("peindre", duree: 30, apres: ["assembler"]),
    Etape("assembler", duree: 20, apres: ["scier", "dessiner"]),
    Etape("scier", duree: 45),
    Etape("dessiner", duree: 15),
    Etape("emballer", duree: 5, apres: ["peindre"]),
])

print("Ordre :", plan.ordre().joined(separator: ", "))
print("Durée :", plan.duree(), "min")
print("Chemin critique :", plan.cheminCritique().joined(separator: " → "))
for (nom, marge) in plan.marges().sorted(by: { $0.key < $1.key }) where marge > 0 {
    print("\(nom) peut attendre \(marge) min")
}

do {
    _ = try Plan([Etape("œuf", duree: 1, apres: ["poule"]), Etape("poule", duree: 1, apres: ["œuf"])])
} catch {
    print("Plan impossible :", error)
}
