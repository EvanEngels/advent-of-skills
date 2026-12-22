// Day 19 tests: fixed cases, then random plannings compared with naive minute-by-minute versions.
using System.Text;

internal sealed class Echec(string message) : Exception(message);

internal static class Checker
{
    private static readonly DateTime Soir = new(2026, 12, 24, 20, 0, 0);

    private static DateTime H(int minutes) => Soir.AddMinutes(minutes);
    private static Livraison L(string ville, string traineau, int debut, int fin, int cadeaux = 10) =>
        new(ville, traineau, H(debut), H(fin), cadeaux);

    private static string V(object? x) => x switch
    {
        null => "null",
        DateTime d => d.ToString("dd/MM HH:mm"),
        Livraison l => $"{l.Ville} ({l.Traineau}, {V(l.Debut)} → {V(l.Fin)}, {l.Cadeaux})",
        ValueTuple<Livraison, Livraison> p => $"{p.Item1.Ville}+{p.Item2.Ville}",
        Bilan b => $"{b.Traineau} : {b.Livraisons} livraison(s), {b.Cadeaux} cadeaux",
        _ => x.ToString() ?? "null",
    };

    private static void Egal<T>(string quoi, T obtenu, T voulu)
    {
        if (!EqualityComparer<T>.Default.Equals(obtenu, voulu))
            throw new Echec($"{quoi}\n  obtenu  : {V(obtenu)}\n  attendu : {V(voulu)}");
    }

    private static void Liste<T>(string quoi, IEnumerable<T>? obtenu, params T[] voulu)
    {
        if (obtenu is null) throw new Echec($"{quoi} : null");
        var o = obtenu.ToList();
        if (o.SequenceEqual(voulu)) return;
        static string Montre(IReadOnlyCollection<T> xs) =>
            xs.Count == 0 ? "(vide)" : string.Join(" | ", xs.Take(6).Select(x => V(x))) + (xs.Count > 6 ? $" … ({xs.Count})" : "");
        throw new Echec($"{quoi}\n  obtenu  : {Montre(o)}\n  attendu : {Montre(voulu)}");
    }

    private static void Lire()
    {
        const string texte = "# La nuit du 24\n\nParis;Comète;2026-12-24 22:00;2026-12-24 22:45;120\r\n  Aix en Provence ; Furie ;2026-12-24 23:30; 2026-12-25 00:30 ;0\n   # fin\n";
        Liste("Lire : commentaires et lignes vides ignorés, espaces retirés", Planning.Lire(texte),
            new Livraison("Paris", "Comète", new(2026, 12, 24, 22, 0, 0), new(2026, 12, 24, 22, 45, 0), 120),
            new Livraison("Aix en Provence", "Furie", new(2026, 12, 24, 23, 30, 0), new(2026, 12, 25, 0, 30, 0), 0));
        Liste("Lire un texte vide", Planning.Lire(""));
    }

    private static void LireInvalide()
    {
        foreach (var (ligne, raison) in new[]
        {
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 22:45", "il manque les cadeaux"),
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 22:45;12;34", "une colonne de trop"),
            (";Comète;2026-12-24 22:00;2026-12-24 22:45;12", "la ville est vide"),
            ("Paris; ;2026-12-24 22:00;2026-12-24 22:45;12", "le traîneau est vide"),
            ("Paris;Comète;24/12/2026 22:00;2026-12-24 22:45;12", "la date n'est pas au bon format"),
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 25:45;12", "25:45 n'existe pas"),
            ("Paris;Comète;2026-12-24 22:45;2026-12-24 22:00;12", "la fin est avant le début"),
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 22:00;12", "la livraison dure 0 minute"),
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 22:45;-3", "le nombre de cadeaux est négatif"),
            ("Paris;Comète;2026-12-24 22:00;2026-12-24 22:45;douze", "« douze » n'est pas un nombre"),
        })
        {
            try
            {
                _ = Planning.Lire($"# planning\n\nLyon;Furie;2026-12-24 22:00;2026-12-24 22:45;5\n{ligne}\n").Count;
            }
            catch (FormatException e)
            {
                if (!e.Message.Contains("ligne 4")) throw new Echec($"« {ligne} » : le message doit contenir « ligne 4 », pas « {e.Message} »");
                continue;
            }
            catch (Exception e) when (e is not Echec)
            {
                throw new Echec($"« {ligne} » : il faut une FormatException, pas {e.GetType().Name}");
            }
            throw new Echec($"« {ligne} » est acceptée, alors que {raison}");
        }
    }

    private static void Bilans()
    {
        Liste("Bilans", Planning.Bilans([L("A", "Tornade", 0, 9, 50), L("B", "Furie", 0, 9, 80), L("C", "Tornade", 9, 12, 40), L("D", "Eclair", 0, 5, 80)]),
            new Bilan("Tornade", 2, 90), new Bilan("Eclair", 1, 80), new Bilan("Furie", 1, 80));
        Liste("Bilans sans livraison", Planning.Bilans([]));
    }

    private static void Conflits()
    {
        Livraison paris = L("Paris", "Furie", 0, 60), lyon = L("Lyon", "Furie", 30, 90), lille = L("Lille", "Eclair", 30, 90),
            nice = L("Nice", "Furie", 90, 120), metz = L("Metz", "Furie", 10, 20), brest = L("Brest", "Furie", 0, 5);
        Liste("deux livraisons du même traîneau qui se chevauchent, données à l'envers", Planning.Conflits([lyon, paris]), (paris, lyon));
        Liste("deux traîneaux différents", Planning.Conflits([paris, lille]));
        Liste("Lyon finit à la minute où Nice commence", Planning.Conflits([lyon, nice]));
        Liste("Metz est entièrement pendant Paris", Planning.Conflits([metz, paris]), (paris, metz));
        Liste("plusieurs conflits, dans l'ordre", Planning.Conflits([nice, lyon, lille, metz, paris, brest]), (brest, paris), (paris, metz), (paris, lyon));
    }

    private static void Creneau()
    {
        Livraison[] p = [L("Lyon", "Furie", 90, 120), L("Paris", "Furie", 0, 60), L("Metz", "Furie", 10, 20), L("Lille", "Eclair", 60, 90)];
        DateTime? C(string t, int duree, int de, int a) => Planning.PremierCreneau(p, t, TimeSpan.FromMinutes(duree), H(de), H(a));
        Egal("30 min pour Furie, entre Paris (→ 21:00) et Lyon (21:30 →)", C("Furie", 30, 0, 600), H(60));
        Egal("31 min : le trou est trop court, il faut attendre la fin de Lyon", C("Furie", 31, 0, 600), H(120));
        Egal("la livraison de Metz, pendant Paris, ne libère pas Furie plus tôt", C("Furie", 10, 15, 600), H(60));
        Egal("Eclair est libre dès l'ouverture", C("Eclair", 60, 0, 600), H(0));
        Egal("un traîneau sans livraison", C("Tornade", 60, 7, 600), H(7));
        Egal("le créneau finit pile à la fermeture", C("Furie", 30, 0, 90), H(60));
        Egal("le créneau dépasse la fermeture d'une minute", C("Furie", 30, 0, 89), null);
        Egal("ouverture après toutes les livraisons", C("Furie", 30, 300, 600), H(300));
    }

    private static void Necessaires()
    {
        Egal("aucune livraison", Planning.TraineauxNecessaires([]), 0);
        Egal("trois livraisons qui s'enchaînent pile", Planning.TraineauxNecessaires([L("A", "x", 0, 10), L("B", "y", 10, 20), L("C", "z", 20, 30)]), 1);
        Egal("trois livraisons en même temps, sur le même traîneau", Planning.TraineauxNecessaires([L("A", "x", 0, 10), L("B", "x", 5, 20), L("C", "x", 9, 30)]), 3);
        Egal("une longue et deux courtes à la suite", Planning.TraineauxNecessaires([L("A", "x", 0, 60), L("B", "x", 5, 20), L("C", "x", 20, 30)]), 2);
    }

    private static void Hasard()
    {
        var graine = int.TryParse(Environment.GetEnvironmentVariable("SEED"), out var s) ? s : Random.Shared.Next(1, 1_000_000);
        var rng = new Random(graine);
        try
        {
            for (var tour = 0; tour < 150; tour++)
            {
                var p = Enumerable.Range(0, rng.Next(1, 14)).Select(i =>
                {
                    var debut = rng.Next(0, 60);
                    return L($"V{i:00}", "ABC"[rng.Next(3)].ToString(), debut, debut + rng.Next(1, 15), rng.Next(0, 5));
                }).ToArray();
                rng.Shuffle(p);

                var tri = (Livraison[])p.Clone();
                Array.Sort(tri, (a, b) => a.Debut != b.Debut ? a.Debut.CompareTo(b.Debut) : string.CompareOrdinal(a.Ville, b.Ville));
                var paires = new List<(Livraison, Livraison)>();
                for (var i = 0; i < tri.Length; i++)
                    for (var j = i + 1; j < tri.Length; j++)
                        if (tri[i].Traineau == tri[j].Traineau && tri[j].Debut < tri[i].Fin) paires.Add((tri[i], tri[j]));
                Liste("Conflits", Planning.Conflits(p), paires.ToArray());

                Egal("TraineauxNecessaires", Planning.TraineauxNecessaires(p),
                    Enumerable.Range(0, 80).Max(m => p.Count(l => l.Debut <= H(m) && H(m) < l.Fin)));

                int duree = rng.Next(1, 20), de = rng.Next(0, 40), a = de + rng.Next(1, 60);
                DateTime? voulu = null;
                for (var m = de; m + duree <= a && voulu is null; m++)
                    if (!p.Any(l => l.Traineau == "A" && l.Debut < H(m + duree) && H(m) < l.Fin)) voulu = H(m);
                Egal($"PremierCreneau de A, {duree} min entre {V(H(de))} et {V(H(a))}, avec {string.Join(", ", tri.Where(l => l.Traineau == "A").Select(V))}",
                    Planning.PremierCreneau(p, "A", TimeSpan.FromMinutes(duree), H(de), H(a)), voulu);
            }
        }
        catch (Echec e)
        {
            throw new Echec($"{e.Message}\nPour rejouer : SEED={graine} ./scripts/check.sh 19 <ton-login> --native");
        }
    }

    private static int Main()
    {
        var sortie = new StreamWriter(Console.OpenStandardOutput(), new UTF8Encoding(false)) { AutoFlush = true };
        Console.SetOut(TextWriter.Null); // what the participant prints is dropped
        int ok = 1, ko = 0;
        sortie.WriteLine("✔ Planning.cs compile");
        foreach (var (nom, test) in new (string, Action)[]
        {
            ("Lire : un planning valide", Lire),
            ("Lire : une ligne invalide donne une FormatException avec son numéro", LireInvalide),
            ("Bilans : par cadeaux, puis par nom", Bilans),
            ("Conflits : les paires qui se chevauchent, dans l'ordre", Conflits),
            ("PremierCreneau : le premier trou assez long", Creneau),
            ("TraineauxNecessaires : le plus de livraisons en même temps", Necessaires),
            ("150 plannings aléatoires", Hasard),
        })
        {
            string? probleme = null;
            var fil = new Thread(() =>
            {
                try { test(); }
                catch (Echec e) { probleme = e.Message; }
                catch (NotImplementedException e) { probleme = $"{e.Message} n'est pas encore écrite"; }
                catch (Exception e) { probleme = $"{e.GetType().Name} : {e.Message}"; }
            }) { IsBackground = true };
            fil.Start();
            if (!fil.Join(TimeSpan.FromSeconds(10))) probleme = "le test tourne encore après 10 s : boucle infinie ?";
            if (probleme is null) ok++; else ko++;
            sortie.WriteLine($"{(probleme is null ? "✔" : "✖")} {nom}");
            foreach (var ligne in probleme?.Split('\n') ?? []) sortie.WriteLine($"  {ligne}");
        }
        sortie.WriteLine($"ℹ tests {ok + ko}\nℹ pass {ok}\nℹ fail {ko}\nℹ skipped 0");
        Environment.Exit(ko == 0 ? 0 : 1);
        return 0;
    }
}
