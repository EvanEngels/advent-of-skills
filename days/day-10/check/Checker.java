// Day 10 tests: compile the participant's *.java files, then call Gps.depuis / plusCourtChemin by
// reflection and compare with a reference Dijkstra. Random maps change on every run (SEED=<n>
// replays a run).
//
//   java Checker.java <solution-dir>
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.lang.reflect.RecordComponent;
import java.net.URL;
import java.net.URLClassLoader;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.PriorityQueue;
import java.util.Random;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.JavaCompiler;
import javax.tools.JavaFileObject;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;

public class Checker {

    static final int RANDOM_MAPS = 25;
    static final int BIG_VILLAGES = 100_000;
    static final int BIG_ROADS = 300_000;
    static final int BIG_QUERIES = 10;
    static final int BIG_LIMIT_S = 15;

    static class Fail extends RuntimeException {
        Fail(String message) { super(message); }
    }

    // ---------- the reference ----------

    /** Parsed reference map: shortest road between each pair, both ways. */
    static Map<String, Map<String, Long>> referenceMap(List<String> lines) {
        Map<String, Map<String, Long>> roads = new HashMap<>();
        for (String line : lines) {
            String t = line.strip();
            if (t.isEmpty() || t.startsWith("#")) continue;
            String[] f = t.split("\\s+");
            long d = Long.parseLong(f[2]);
            roads.computeIfAbsent(f[0], k -> new HashMap<>()).merge(f[1], d, Math::min);
            roads.computeIfAbsent(f[1], k -> new HashMap<>()).merge(f[0], d, Math::min);
        }
        return roads;
    }

    /** Shortest distance, or -1 when there is no path (or an unknown village). */
    static long referenceDistance(Map<String, Map<String, Long>> roads, String from, String to) {
        if (!roads.containsKey(from) || !roads.containsKey(to)) return -1;
        Map<String, Long> best = new HashMap<>();
        PriorityQueue<Object[]> queue = new PriorityQueue<>((a, b) -> Long.compare((long) a[1], (long) b[1]));
        best.put(from, 0L);
        queue.add(new Object[] {from, 0L});
        while (!queue.isEmpty()) {
            Object[] cur = queue.poll();
            String v = (String) cur[0];
            long d = (long) cur[1];
            if (d > best.get(v)) continue;
            if (v.equals(to)) return d;
            for (Map.Entry<String, Long> r : roads.get(v).entrySet()) {
                long nd = d + r.getValue();
                Long old = best.get(r.getKey());
                if (old == null || nd < old) {
                    best.put(r.getKey(), nd);
                    queue.add(new Object[] {r.getKey(), nd});
                }
            }
        }
        return -1;
    }

    // ---------- the participant's code, by reflection ----------

    record Answer(List<?> etapes, long distance) {}

    static Method depuis;
    static Method plusCourtChemin;
    static Method etapesAccessor;
    static Method distanceAccessor;

    static Object carte(List<String> lines) {
        try {
            return depuis.invoke(null, List.copyOf(lines));
        } catch (InvocationTargetException e) {
            Throwable c = e.getCause();
            throw new Fail("Gps.depuis a levé " + c.getClass().getSimpleName() + " : " + c.getMessage()
                    + "\n  La carte :\n" + show(lines));
        } catch (IllegalAccessException e) {
            throw new Fail("Gps.depuis n'est pas accessible : " + e.getMessage());
        }
    }

    static Answer chemin(Object gps, String from, String to) {
        Object result;
        try {
            result = plusCourtChemin.invoke(gps, from, to);
        } catch (InvocationTargetException e) {
            Throwable c = e.getCause();
            throw new Fail("plusCourtChemin(\"" + from + "\", \"" + to + "\") a levé " + c.getClass().getSimpleName()
                    + " : " + c.getMessage() + ". Pas de chemin, c'est Optional.empty().");
        } catch (IllegalAccessException e) {
            throw new Fail("plusCourtChemin n'est pas accessible : " + e.getMessage());
        }
        if (result == null) {
            throw new Fail("plusCourtChemin(\"" + from + "\", \"" + to + "\") a renvoyé null au lieu d'un Optional.");
        }
        Optional<?> o = (Optional<?>) result;
        if (o.isEmpty()) return null;
        try {
            Object t = o.get();
            return new Answer((List<?>) etapesAccessor.invoke(t), (long) distanceAccessor.invoke(t));
        } catch (ReflectiveOperationException | ClassCastException e) {
            throw new Fail("plusCourtChemin(\"" + from + "\", \"" + to + "\") n'a pas renvoyé un Trajet lisible : " + e);
        }
    }

    static String show(List<String> lines) {
        List<String> shown = lines.size() <= 40 ? lines : lines.subList(0, 40);
        String text = shown.stream().map(l -> "    " + l).collect(Collectors.joining("\n"));
        return lines.size() <= 40 ? text : text + "\n    … (" + lines.size() + " lignes)";
    }

    /** Checks one query against the reference: any shortest path is accepted. */
    static void expect(Object gps, Map<String, Map<String, Long>> roads, String from, String to, String context) {
        long want = referenceDistance(roads, from, to);
        Answer got = chemin(gps, from, to);
        String q = "plusCourtChemin(\"" + from + "\", \"" + to + "\")";
        if (want < 0) {
            if (got != null) throw new Fail(q + " a trouvé " + got.etapes() + " (" + got.distance() + "), attendu Optional.empty()." + context);
            return;
        }
        if (got == null) throw new Fail(q + " a renvoyé Optional.empty(), alors qu'un chemin de " + want + " m existe." + context);
        List<?> e = got.etapes();
        if (e == null || e.isEmpty()) throw new Fail(q + " : les étapes sont vides." + context);
        if (!from.equals(e.get(0)) || !to.equals(e.get(e.size() - 1))) {
            throw new Fail(q + " : les étapes " + e + " doivent commencer par " + from + " et finir par " + to + "." + context);
        }
        long sum = 0;
        for (int i = 0; i + 1 < e.size(); i++) {
            Long road = roads.getOrDefault(String.valueOf(e.get(i)), Map.of()).get(String.valueOf(e.get(i + 1)));
            if (road == null) throw new Fail(q + " : pas de route entre " + e.get(i) + " et " + e.get(i + 1) + " dans " + e + "." + context);
            sum += road;
        }
        if (sum != got.distance()) {
            throw new Fail(q + " : les routes de " + e + " font " + sum + " m, mais la distance annoncée est " + got.distance() + "." + context);
        }
        if (got.distance() != want) {
            throw new Fail(q + " : " + e + " fait " + got.distance() + " m, le plus court chemin fait " + want + " m." + context);
        }
    }

    // ---------- tests ----------

    static final List<String> SIMPLE = List.of(
            "Pôle_Nord Laponie 300",
            "Pôle_Nord Groenland 200",
            "Groenland Islande 400",
            "Laponie Islande 900",
            "Laponie Norvège 150",
            "Norvège Islande 1000",
            "Islande Irlande 900",
            "Norvège Écosse 800",
            "Écosse Irlande 300",
            "Irlande Bretagne 500",
            "Écosse Bretagne 1100",
            "Pôle_Nord Atelier 10",
            "Pôle_Nord Entrepôt 1",
            "Entrepôt Atelier 1");

    static void tSimple() {
        Object gps = carte(SIMPLE);
        Map<String, Map<String, Long>> roads = referenceMap(SIMPLE);
        String[][] queries = {
            {"Pôle_Nord", "Islande"}, {"Pôle_Nord", "Bretagne"}, {"Bretagne", "Pôle_Nord"}, {"Pôle_Nord", "Atelier"},
            {"Atelier", "Écosse"}, {"Groenland", "Norvège"}, {"Irlande", "Laponie"}, {"Entrepôt", "Bretagne"},
        };
        for (String[] q : queries) expect(gps, roads, q[0], q[1], "\n  La carte :\n" + show(SIMPLE));
    }

    static void tParsing() {
        List<String> lines = List.of(
                "# La carte des lutins, version 3",
                "",
                "Atelier   Écurie\t30",
                "  Écurie Forge 25  ",
                "# Le raccourci par le lac gelé",
                "Atelier\tLac 5",
                "Lac Forge 90",
                "",
                "Forge Lac 10",
                "Écurie Atelier 70",
                "\t# fin");
        Object gps = carte(lines);
        Map<String, Map<String, Long>> roads = referenceMap(lines);
        String ctx = "\n  La carte :\n" + show(lines);
        String[][] queries = {{"Atelier", "Forge"}, {"Forge", "Atelier"}, {"Écurie", "Lac"}, {"Lac", "Écurie"}, {"Atelier", "Écurie"}};
        for (String[] q : queries) expect(gps, roads, q[0], q[1], ctx);
    }

    static void tInvalid() {
        String[][] cases = {
            {"Atelier Forge", "2"}, {"Atelier Forge 10 20", "2"}, {"Atelier Forge dix", "3"},
            {"Atelier Forge 0", "2"}, {"Atelier Forge -5", "4"}, {"Atelier Atelier 3", "2"}, {"Atelier Forge 2.5", "3"},
        };
        for (String[] c : cases) {
            int at = Integer.parseInt(c[1]);
            List<String> lines = new ArrayList<>();
            for (int i = 1; i < at; i++) lines.add(i == 1 ? "# carte" : (i % 2 == 0 ? "Lac Écurie 7" : ""));
            lines.add(c[0]);
            lines.add("Lac Forge 3");
            Throwable thrown = null;
            try {
                depuis.invoke(null, List.copyOf(lines));
            } catch (InvocationTargetException e) {
                thrown = e.getCause();
            } catch (IllegalAccessException e) {
                throw new Fail("Gps.depuis n'est pas accessible : " + e.getMessage());
            }
            String ctx = "\n  La carte :\n" + show(lines);
            if (!(thrown instanceof IllegalArgumentException)) {
                throw new Fail("La ligne « " + c[0] + " » est invalide : Gps.depuis doit lever IllegalArgumentException, "
                        + (thrown == null ? "elle n'a rien levé." : "elle a levé " + thrown.getClass().getSimpleName() + ".") + ctx);
            }
            String msg = String.valueOf(thrown.getMessage());
            if (!msg.toLowerCase(Locale.ROOT).matches("(?s).*ligne\\s*" + at + "(\\D.*)?")) {
                throw new Fail("La ligne « " + c[0] + " » est invalide : le message doit donner son numéro (« ligne " + at
                        + " »), il dit « " + msg + " »." + ctx);
            }
        }
    }

    static void tNoPath() {
        List<String> lines = List.of("Atelier Forge 4", "Forge Écurie 6", "Île_Perdue Phare 3");
        Object gps = carte(lines);
        Map<String, Map<String, Long>> roads = referenceMap(lines);
        String ctx = "\n  La carte :\n" + show(lines);
        String[][] queries = {
            {"Atelier", "Phare"}, {"Phare", "Écurie"}, {"Atelier", "Paris"}, {"Paris", "Atelier"}, {"Paris", "Paris"},
            {"Forge", "Forge"}, {"Phare", "Île_Perdue"},
        };
        for (String[] q : queries) expect(gps, roads, q[0], q[1], ctx);
        Answer same = chemin(gps, "Forge", "Forge");
        if (same.etapes().size() != 1) throw new Fail("Départ = arrivée : les étapes sont [Forge], pas " + same.etapes() + ".");
        Object empty = carte(List.of());
        if (chemin(empty, "Atelier", "Atelier") != null) throw new Fail("Une carte vide ne connaît aucun village : Optional.empty() attendu.");
    }

    static void tBig() {
        List<String> lines = List.of(
                "# Les routes du traîneau se mesurent en mètres, et le monde est grand.",
                "Pôle_Nord Groenland 3000000000",
                "Groenland Islande 2900000000",
                "Islande Açores 4100000000",
                "Açores Madère 1000000000",
                "Pôle_Nord Madère 11500000000",
                "Madère Canaries 500000000");
        Object gps = carte(lines);
        Map<String, Map<String, Long>> roads = referenceMap(lines);
        String ctx = "\n  La carte :\n" + show(lines);
        expect(gps, roads, "Pôle_Nord", "Canaries", ctx);
        expect(gps, roads, "Canaries", "Groenland", ctx);
        expect(gps, roads, "Pôle_Nord", "Açores", ctx);
    }

    static final String[] NAMES = {
        "Pôle_Nord", "Atelier", "Écurie", "Forge", "Lac_Gelé", "Rovaniemi", "Tromsø", "Reykjavík", "Nuuk", "Oslo",
        "Bergen", "Kiruna", "Laponie", "Phare", "Moulin", "Sapinière", "Igloo", "Glacier", "Fjord", "Aurore",
    };

    static void tRandom(long seed) {
        Random rnd = new Random(seed);
        for (int g = 1; g <= RANDOM_MAPS; g++) {
            int n = 5 + rnd.nextInt(36);
            List<String> villages = new ArrayList<>();
            for (int i = 0; i < n; i++) villages.add(NAMES[i % NAMES.length] + (i < NAMES.length ? "" : "_" + (i / NAMES.length)));
            List<String> lines = new ArrayList<>();
            lines.add("# Carte aléatoire n°" + g + ", à ne pas prendre pour une route");
            int roadsCount = n + rnd.nextInt(2 * n + 1);
            for (int k = 0; k < roadsCount; k++) {
                // Mostly connected, sometimes not: a few villages only link to each other.
                int a = rnd.nextInt(n);
                int b = rnd.nextInt(n);
                if (a == b) continue;
                if ((a < 3) != (b < 3) && g % 4 == 0) continue;
                lines.add(villages.get(a) + " " + villages.get(b) + " " + (1 + rnd.nextInt(rnd.nextBoolean() ? 20 : 500)));
                if (rnd.nextInt(8) == 0) lines.add(villages.get(b) + " " + villages.get(a) + " " + (1 + rnd.nextInt(600)));
                if (rnd.nextInt(10) == 0) lines.add(rnd.nextBoolean() ? "" : "# route " + k);
            }
            Object gps = carte(lines);
            Map<String, Map<String, Long>> roads = referenceMap(lines);
            String ctx = "\n  Carte aléatoire n°" + g + " :\n" + show(lines)
                    + "\n  (graine " + seed + " : SEED=" + seed + " ./scripts/check.sh 10 <ton-login> --native rejoue ces cartes)";
            for (int q = 0; q < 60; q++) {
                String from = q % 20 == 7 ? "Paris" : villages.get(rnd.nextInt(n));
                String to = q % 15 == 3 ? from : villages.get(rnd.nextInt(n));
                expect(gps, roads, from, to, ctx);
            }
        }
    }

    static List<String> bigLines;
    static Map<String, Map<String, Long>> bigRoads;
    static String[][] bigQueries;

    static void prepareBig(long seed) {
        Random rnd = new Random(seed ^ 0x5DEECE66DL);
        bigLines = new ArrayList<>(BIG_ROADS);
        for (int i = 1; i < BIG_VILLAGES; i++) {
            bigLines.add("V" + rnd.nextInt(i) + " V" + i + " " + (1 + rnd.nextInt(1000)));
        }
        while (bigLines.size() < BIG_ROADS) {
            int a = rnd.nextInt(BIG_VILLAGES);
            int b = rnd.nextInt(BIG_VILLAGES);
            if (a != b) bigLines.add("V" + a + " V" + b + " " + (1 + rnd.nextInt(1000)));
        }
        bigRoads = referenceMap(bigLines);
        bigQueries = new String[BIG_QUERIES][];
        for (int q = 0; q < BIG_QUERIES; q++) {
            bigQueries[q] = new String[] {"V" + rnd.nextInt(BIG_VILLAGES), "V" + rnd.nextInt(BIG_VILLAGES)};
            referenceDistance(bigRoads, bigQueries[q][0], bigQueries[q][1]); // warm the reference up
        }
    }

    static void tLarge() {
        Object gps = carte(bigLines);
        for (String[] q : bigQueries) expect(gps, bigRoads, q[0], q[1], "\n  (la grande carte : " + BIG_VILLAGES + " villages, " + BIG_ROADS + " routes)");
    }

    // ---------- compiling and loading ----------

    static String compile(Path solution, Path out) throws Exception {
        List<Path> sources;
        try (Stream<Path> s = Files.list(solution)) {
            sources = s.filter(p -> p.getFileName().toString().endsWith(".java") && Files.isRegularFile(p)).sorted().toList();
        }
        if (sources.stream().noneMatch(p -> p.getFileName().toString().equals("Gps.java"))) {
            return "fichier Gps.java introuvable.";
        }
        JavaCompiler javac = ToolProvider.getSystemJavaCompiler();
        if (javac == null) return "pas de compilateur Java : il faut un JDK, pas seulement un JRE.";
        DiagnosticCollector<JavaFileObject> diags = new DiagnosticCollector<>();
        try (StandardJavaFileManager fm = javac.getStandardFileManager(diags, Locale.FRENCH, java.nio.charset.StandardCharsets.UTF_8)) {
            List<String> options = List.of("-d", out.toString(), "-encoding", "UTF-8", "-proc:none", "-nowarn", "-implicit:class");
            boolean ok = javac.getTask(null, fm, diags, options, null, fm.getJavaFileObjectsFromPaths(sources)).call();
            if (ok) return null;
        }
        StringBuilder sb = new StringBuilder("javac refuse le code :");
        int shown = 0;
        for (Diagnostic<? extends JavaFileObject> d : diags.getDiagnostics()) {
            if (d.getKind() != Diagnostic.Kind.ERROR || shown++ >= 8) continue;
            String file = d.getSource() == null ? "?" : Path.of(d.getSource().toUri()).getFileName().toString();
            sb.append("\n  ").append(file).append(", ligne ").append(d.getLineNumber()).append(" : ").append(d.getMessage(Locale.FRENCH));
        }
        return sb.toString();
    }

    static String bind(ClassLoader loader) {
        Class<?> gps;
        try {
            gps = loader.loadClass("Gps");
        } catch (ClassNotFoundException e) {
            return "pas de classe Gps (dans le paquet par défaut, sans `package`).";
        }
        try {
            depuis = gps.getMethod("depuis", List.class);
        } catch (NoSuchMethodException e) {
            return "Gps n'a pas de méthode `public static Gps depuis(List<String> lignes)`.";
        }
        if (!Modifier.isStatic(depuis.getModifiers()) || depuis.getReturnType() != gps) {
            return "Gps.depuis doit être `public static Gps depuis(List<String> lignes)`.";
        }
        try {
            plusCourtChemin = gps.getMethod("plusCourtChemin", String.class, String.class);
        } catch (NoSuchMethodException e) {
            return "Gps n'a pas de méthode `public Optional<Trajet> plusCourtChemin(String depart, String arrivee)`.";
        }
        if (Modifier.isStatic(plusCourtChemin.getModifiers()) || plusCourtChemin.getReturnType() != Optional.class) {
            return "plusCourtChemin doit être `public Optional<Trajet> plusCourtChemin(String depart, String arrivee)`, une méthode d'instance.";
        }
        Class<?> trajet = null;
        for (String name : new String[] {"Gps$Trajet", "Trajet"}) {
            try {
                trajet = loader.loadClass(name);
                break;
            } catch (ClassNotFoundException e) {
                // try the next one
            }
        }
        if (trajet == null || !trajet.isRecord()) {
            return "pas de record Trajet : `public record Trajet(List<String> etapes, long distance) {}`, dans Gps ou à côté.";
        }
        Map<String, RecordComponent> parts = new HashMap<>();
        for (RecordComponent c : trajet.getRecordComponents()) parts.put(c.getName(), c);
        RecordComponent etapes = parts.get("etapes");
        RecordComponent distance = parts.get("distance");
        if (etapes == null || !List.class.isAssignableFrom(etapes.getType())) {
            return "le record Trajet doit avoir un composant `List<String> etapes`.";
        }
        if (distance == null || distance.getType() != long.class) {
            return "le record Trajet doit avoir un composant `long distance` (un long : les distances dépassent la capacité d'un int).";
        }
        etapesAccessor = etapes.getAccessor();
        distanceAccessor = distance.getAccessor();
        for (Method m : new Method[] {depuis, plusCourtChemin, etapesAccessor, distanceAccessor}) m.setAccessible(true);
        return null;
    }

    // ---------- main ----------

    interface Body {
        void run() throws Exception;
    }

    record Test(String name, int limitSeconds, Body body) {}

    static int passed, failed, skipped;

    static void report(String name, String error) {
        if (error == null) {
            passed++;
            System.out.println("✔ " + name);
        } else {
            failed++;
            System.out.println("✖ " + name);
            for (String line : error.split("\n")) System.out.println("  " + line);
        }
    }

    public static void main(String[] args) throws Exception {
        if (args.length != 1) {
            System.err.println("Usage: java Checker.java <solution-dir>");
            System.exit(2);
        }
        String env = System.getenv("SEED");
        long seed = env != null && env.matches("\\d+") ? Long.parseLong(env) : new SecureRandom().nextInt(Integer.MAX_VALUE);
        Path solution = Path.of(args[0]).toAbsolutePath();
        Path out = Files.createTempDirectory("gps-");

        List<Test> tests = List.of(
                new Test("une petite carte : le plus court chemin et sa distance", 10, Checker::tSimple),
                new Test("la carte : commentaires, espaces, routes à double sens et en double", 10, Checker::tParsing),
                new Test("une ligne invalide lève IllegalArgumentException, avec son numéro", 10, Checker::tInvalid),
                new Test("pas de chemin : village inconnu ou coupé du reste, et départ = arrivée", 10, Checker::tNoPath),
                new Test("des distances de plusieurs milliards de mètres", 10, Checker::tBig),
                new Test(RANDOM_MAPS + " cartes aléatoires, 60 trajets chacune", 30, () -> tRandom(seed)),
                new Test("une grande carte : " + BIG_VILLAGES / 1000 + " 000 villages, " + BIG_QUERIES + " trajets en moins de " + BIG_LIMIT_S + " s",
                        BIG_LIMIT_S, Checker::tLarge));

        String compileError = compile(solution, out);
        report("Gps.java compile", compileError);
        String bindError = null;
        if (compileError == null) {
            URLClassLoader loader = new URLClassLoader(new URL[] {out.toUri().toURL()}, Checker.class.getClassLoader());
            bindError = bind(loader);
            report("les signatures : Gps.depuis, plusCourtChemin et le record Trajet", bindError);
        } else {
            skipped++;
            System.out.println("﹣ les signatures : Gps.depuis, plusCourtChemin et le record Trajet # SKIP Gps.java ne compile pas");
        }

        if (compileError != null || bindError != null) {
            for (Test t : tests) {
                skipped++;
                System.out.println("﹣ " + t.name() + " # SKIP " + (compileError != null ? "Gps.java ne compile pas" : "les signatures ne correspondent pas"));
            }
        } else {
            prepareBig(seed);
            for (Test t : tests) {
                ExecutorService ex = Executors.newSingleThreadExecutor(r -> {
                    Thread th = new Thread(r);
                    th.setDaemon(true);
                    return th;
                });
                Future<?> f = ex.submit(() -> {
                    t.body().run();
                    return null;
                });
                String error = null;
                try {
                    f.get(t.limitSeconds(), TimeUnit.SECONDS);
                } catch (TimeoutException e) {
                    error = "plus de " + t.limitSeconds() + " s : l'algorithme est trop lent (ou ne s'arrête pas). "
                            + "Dijkstra avec une PriorityQueue explore chaque route une fois.";
                } catch (java.util.concurrent.ExecutionException e) {
                    Throwable c = e.getCause();
                    error = c instanceof Fail ? c.getMessage() : c.getClass().getSimpleName() + " : " + c.getMessage();
                    if (c instanceof StackOverflowError) error = "StackOverflowError : une récursion trop profonde.";
                    if (c instanceof OutOfMemoryError) error = "OutOfMemoryError : la mémoire est saturée.";
                }
                ex.shutdownNow();
                report(t.name(), error);
            }
        }

        int total = tests.size() + 2;
        System.out.println("ℹ tests " + total);
        System.out.println("ℹ pass " + passed);
        System.out.println("ℹ fail " + failed);
        System.out.println("ℹ skipped " + skipped);
        System.out.flush();
        Runtime.getRuntime().halt(failed > 0 || skipped > 0 ? 1 : 0);
    }
}
