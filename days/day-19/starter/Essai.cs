// Pour essayer : dotnet run
var planning = Planning.Lire("""
    # La nuit du 24
    Paris;Comète;2026-12-24 22:00;2026-12-24 22:45;120
    Lyon;Comète;2026-12-24 22:30;2026-12-24 23:15;80
    Lille;Tornade;2026-12-24 23:30;2026-12-25 00:30;150
    """);

foreach (var b in Planning.Bilans(planning))
    Console.WriteLine($"{b.Traineau} : {b.Livraisons} livraison(s), {b.Cadeaux} cadeaux");
foreach (var (a, b) in Planning.Conflits(planning))
    Console.WriteLine($"Conflit : {a.Ville} et {b.Ville}");
var creneau = Planning.PremierCreneau(
    planning, "Comète", TimeSpan.FromMinutes(30), new DateTime(2026, 12, 24, 22, 0, 0), new DateTime(2026, 12, 25, 6, 0, 0));
Console.WriteLine($"Comète est libre à {creneau:HH:mm}");
Console.WriteLine($"Traîneaux nécessaires : {Planning.TraineauxNecessaires(planning)}");
