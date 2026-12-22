/// <summary>Une livraison : une ville, un traîneau, un début, une fin et un nombre de cadeaux.</summary>
public record Livraison(string Ville, string Traineau, DateTime Debut, DateTime Fin, int Cadeaux);

/// <summary>Le bilan d'un traîneau : combien de livraisons, combien de cadeaux.</summary>
public record Bilan(string Traineau, int Livraisons, int Cadeaux);
