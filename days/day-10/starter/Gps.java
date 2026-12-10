import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Jour 10 — le GPS du traîneau.
 *
 *   java Gps.java carte.txt Pôle_Nord Bretagne
 *
 * Le main est déjà écrit : il lit la carte, appelle TES méthodes et affiche le trajet.
 */
public final class Gps {

    /** Un trajet : les villages traversés, du départ à l'arrivée, et la distance totale en mètres. */
    public record Trajet(List<String> etapes, long distance) {}

    // TODO : choisis comment ranger les routes (indice : une Map par village).

    private Gps() {}

    /** Lit la carte : une route par ligne, « village village distance ». Les règles exactes sont dans le README. */
    public static Gps depuis(List<String> lignes) {
        Gps gps = new Gps();
        // TODO : lire chaque ligne, ignorer les commentaires et les lignes vides,
        // lever une IllegalArgumentException avec le numéro de la ligne si elle est invalide.
        return gps;
    }

    /** Le plus court chemin, ou Optional.empty() si l'un des villages est inconnu ou s'il n'y a pas de chemin. */
    public Optional<Trajet> plusCourtChemin(String depart, String arrivee) {
        // TODO : l'algorithme de Dijkstra.
        return Optional.empty();
    }

    // java Gps.java carte.txt Pôle_Nord Paris
    public static void main(String[] args) throws IOException {
        if (args.length != 3) {
            System.err.println("Usage : java Gps.java <carte> <départ> <arrivée>");
            System.exit(2);
        }
        Gps gps;
        try {
            gps = depuis(Files.readAllLines(Path.of(args[0]), StandardCharsets.UTF_8));
        } catch (IllegalArgumentException e) {
            System.err.println(args[0] + ", " + e.getMessage());
            System.exit(2);
            return;
        }
        Optional<Trajet> trajet = gps.plusCourtChemin(args[1], args[2]);
        if (trajet.isEmpty()) {
            System.out.println("Aucun chemin de " + args[1] + " à " + args[2] + ".");
            System.exit(1);
        }
        System.out.println(String.join(" → ", trajet.get().etapes()));
        System.out.println(trajet.get().distance() + " m");
    }
}
