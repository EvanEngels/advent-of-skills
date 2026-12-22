/// Jour 21 — le plan de fabrication. Les règles exactes sont dans le README.
public struct Plan {
    private let etapes: [Etape]

    /// Vérifie le plan : lance une ErreurPlan s'il est impossible.
    public init(_ etapes: [Etape]) throws {
        // TODO : doublons, étapes inconnues, cycles.
        self.etapes = etapes
    }

    /// Un ordre de travail valable, le plus petit nom d'abord quand on a le choix.
    public func ordre() -> [String] {
        [] // TODO
    }

    /// Le temps total, avec autant de lutins qu'il faut.
    public func duree() -> Int {
        0 // TODO
    }

    /// Le début au plus tôt de chaque étape.
    public func debuts() -> [String: Int] {
        [:] // TODO
    }

    /// Le retard que chaque étape peut prendre sans retarder la fin.
    public func marges() -> [String: Int] {
        [:] // TODO
    }

    /// Une suite d'étapes, chacune attendant la précédente, qui dure tout le plan.
    public func cheminCritique() -> [String] {
        [] // TODO
    }
}
