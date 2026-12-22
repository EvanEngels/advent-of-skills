/// Une étape de fabrication : son nom, sa durée en minutes, et les étapes à finir avant de la commencer.
public struct Etape: Hashable, Sendable {
    public let nom: String
    public let duree: Int
    public let apres: [String]

    public init(_ nom: String, duree: Int, apres: [String] = []) {
        self.nom = nom
        self.duree = duree
        self.apres = apres
    }
}

public enum ErreurPlan: Error, Equatable {
    /// Deux étapes portent ce nom.
    case doublon(String)
    /// `etape` attend `attend`, qui n'existe pas.
    case inconnue(etape: String, attend: String)
    /// Chaque étape attend la suivante, et la dernière attend la première.
    case cycle([String])
}
