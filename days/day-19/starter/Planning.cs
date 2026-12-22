/// <summary>Jour 19 — le planning des livraisons. Les règles exactes sont dans le README.</summary>
public static class Planning
{
    /// <summary>Lit le planning, une livraison par ligne.</summary>
    public static IReadOnlyList<Livraison> Lire(string texte) =>
        throw new NotImplementedException("Lire");

    /// <summary>Un bilan par traîneau, du plus chargé au moins chargé.</summary>
    public static IReadOnlyList<Bilan> Bilans(IEnumerable<Livraison> livraisons) =>
        throw new NotImplementedException("Bilans");

    /// <summary>Les paires de livraisons d'un même traîneau qui se chevauchent.</summary>
    public static IReadOnlyList<(Livraison Premiere, Livraison Seconde)> Conflits(IEnumerable<Livraison> livraisons) =>
        throw new NotImplementedException("Conflits");

    /// <summary>Le premier moment où ce traîneau est libre pendant toute la durée, ou null.</summary>
    public static DateTime? PremierCreneau(
        IEnumerable<Livraison> livraisons, string traineau, TimeSpan duree, DateTime ouverture, DateTime fermeture) =>
        throw new NotImplementedException("PremierCreneau");

    /// <summary>Le nombre minimum de traîneaux pour faire toutes ces livraisons.</summary>
    public static int TraineauxNecessaires(IEnumerable<Livraison> livraisons) =>
        throw new NotImplementedException("TraineauxNecessaires");
}
