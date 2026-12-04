// Day 4 tests: build the participant's wc, then compare its output with counts computed here.
//
// The texts are generated at random on every run (SEED=<n> replays a run), so hard-coding the
// expected numbers can never pass. Each random text forces the cases that matter: multi-byte
// characters, tabs, empty lines.
package main

import (
	"bytes"
	"context"
	"errors"
	"fmt"
	"math/rand"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strconv"
	"strings"
	"time"
)

const runTimeout = 5 * time.Second

var vocabulary = []string{
	"neige", "sapin", "étoile", "lutin", "renne", "cadeau", "bûche", "guirlande", "chocolat", "décembre",
	"traîneau", "flocon", "gâteau", "Noël", "hiver", "café", "crème", "forêt", "fenêtre", "naïf",
	"über", "smørrebrød", "🎄", "🎁", "go", "wc", "a", "l'âtre", "chaud,", "froid.",
}

var separators = []string{" ", " ", " ", "  ", "\t", " \t ", "\n", "\n\n", "\n\t"}

type env struct {
	bin  string
	dir  string
	seed int64
	rng  *rand.Rand
}

type result struct {
	stdout, stderr string
	code           int
}

// ---------- expected counts, computed from the raw bytes ----------

func counts(data []byte) (lines, words, size int) {
	return bytes.Count(data, []byte{'\n'}), len(bytes.Fields(data)), len(data)
}

func expected(data []byte, l, w, c bool, name string) []string {
	lines, words, size := counts(data)
	if !l && !w && !c {
		l, w, c = true, true, true
	}
	var out []string
	if l {
		out = append(out, strconv.Itoa(lines))
	}
	if w {
		out = append(out, strconv.Itoa(words))
	}
	if c {
		out = append(out, strconv.Itoa(size))
	}
	if name != "" {
		out = append(out, name)
	}
	return out
}

// ---------- random texts ----------

func randomText(rng *rand.Rand) []byte {
	var b strings.Builder
	if rng.Intn(2) == 0 {
		b.WriteString("  ")
	}
	n := 40 + rng.Intn(300)
	forced := map[int]string{rng.Intn(n): "étoile", rng.Intn(n): "🎄"}
	tab := rng.Intn(n)
	for i := 0; i < n; i++ {
		word := vocabulary[rng.Intn(len(vocabulary))]
		if f, ok := forced[i]; ok {
			word = f
		}
		b.WriteString(word)
		if i == tab {
			b.WriteString("\t")
		} else {
			b.WriteString(separators[rng.Intn(len(separators))])
		}
	}
	b.WriteString("\n")
	return []byte(b.String())
}

// ---------- running the participant's program ----------

func (e *env) run(stdin []byte, args ...string) (result, error) {
	ctx, cancel := context.WithTimeout(context.Background(), runTimeout)
	defer cancel()
	cmd := exec.CommandContext(ctx, e.bin, args...)
	cmd.Dir = e.dir
	cmd.Stdin = bytes.NewReader(stdin)
	var stdout, stderr bytes.Buffer
	cmd.Stdout, cmd.Stderr = &stdout, &stderr
	err := cmd.Run()
	res := result{stdout: stdout.String(), stderr: stderr.String()}
	if ctx.Err() != nil {
		return res, fmt.Errorf("`%s` ne s'est pas terminé en %s. Le programme attend peut-être l'entrée standard alors qu'il a reçu un fichier.", command(args), runTimeout)
	}
	var exitErr *exec.ExitError
	if errors.As(err, &exitErr) {
		res.code = exitErr.ExitCode()
	} else if err != nil {
		return res, fmt.Errorf("impossible de lancer le programme : %v", err)
	}
	return res, nil
}

func command(args []string) string {
	return strings.TrimSpace("wc " + strings.Join(args, " "))
}

func short(s string) string {
	s = strings.TrimRight(s, "\n")
	if len(s) > 160 {
		s = s[:160] + "…"
	}
	return s
}

// expect runs wc and checks that stdout holds exactly the expected values, separated by spaces.
func (e *env) expect(stdin []byte, want []string, args ...string) error {
	res, err := e.run(stdin, args...)
	if err != nil {
		return err
	}
	if res.code != 0 {
		return fmt.Errorf("`%s` : code de sortie %d, attendu 0.\n%s", command(args), res.code, short(res.stderr))
	}
	got := strings.Fields(res.stdout)
	if strings.Join(got, " ") != strings.Join(want, " ") {
		return fmt.Errorf("`%s` : affiché « %s », attendu « %s ».", command(args), short(res.stdout), strings.Join(want, " "))
	}
	return nil
}

func (e *env) write(name string, data []byte) {
	if err := os.WriteFile(filepath.Join(e.dir, name), data, 0o644); err != nil {
		panic(err)
	}
}

func (e *env) withSeed(err error) error {
	if err == nil {
		return nil
	}
	return fmt.Errorf("%v\n(texte aléatoire, graine %d : SEED=%d ./scripts/check.sh 4 <ton-login> --native le rejoue)", err, e.seed, e.seed)
}

// ---------- build ----------

func goVersion() string {
	v := strings.TrimPrefix(runtime.Version(), "go")
	parts := strings.SplitN(v, ".", 3)
	if len(parts) < 2 {
		return "1.21"
	}
	return parts[0] + "." + strings.TrimFunc(parts[1], func(r rune) bool { return r < '0' || r > '9' })
}

// build copies the participant's .go files to a fresh module (their go.mod is ignored, so the
// Go version they have installed doesn't matter) and compiles it.
func build(solution, work string) (string, error) {
	src := filepath.Join(work, "src")
	if err := os.MkdirAll(src, 0o755); err != nil {
		return "", err
	}
	entries, err := os.ReadDir(solution)
	if err != nil {
		return "", err
	}
	n := 0
	for _, entry := range entries {
		name := entry.Name()
		if !entry.Type().IsRegular() || !strings.HasSuffix(name, ".go") || strings.HasSuffix(name, "_test.go") {
			continue
		}
		data, err := os.ReadFile(filepath.Join(solution, name))
		if err != nil {
			return "", err
		}
		if err := os.WriteFile(filepath.Join(src, name), data, 0o644); err != nil {
			return "", err
		}
		n++
	}
	if n == 0 {
		return "", errors.New("aucun fichier .go dans ton dossier : il faut au moins un main.go.")
	}
	mod := "module wc\n\ngo " + goVersion() + "\n"
	if err := os.WriteFile(filepath.Join(src, "go.mod"), []byte(mod), 0o644); err != nil {
		return "", err
	}
	bin := filepath.Join(work, "wc")
	cmd := exec.Command("go", "build", "-o", bin, ".")
	cmd.Dir = src
	cmd.Env = append(os.Environ(), "GOTOOLCHAIN=local", "GOFLAGS=", "GOWORK=off", "CGO_ENABLED=0")
	if out, err := cmd.CombinedOutput(); err != nil {
		return "", fmt.Errorf("go build a échoué :\n%s", strings.TrimSpace(string(out)))
	}
	if _, err := os.Stat(bin); err != nil {
		return "", errors.New("go build n'a produit aucun programme : ton fichier doit être dans `package main`, avec une `func main()`.")
	}
	return bin, nil
}

// ---------- tests ----------

type test struct {
	name string
	run  func(e *env) error
}

var tests = []test{
	{"sans option : lignes, mots et octets d'un fichier", func(e *env) error {
		for i := 1; i <= 3; i++ {
			text := randomText(e.rng)
			name := fmt.Sprintf("texte-%d.txt", i)
			e.write(name, text)
			if err := e.expect(nil, expected(text, false, false, false, name), name); err != nil {
				return e.withSeed(err)
			}
		}
		return nil
	}},
	{"-l, -w et -c, seuls ou ensemble", func(e *env) error {
		text := randomText(e.rng)
		e.write("lettre.txt", text)
		for _, flags := range [][]string{{"-l"}, {"-w"}, {"-c"}, {"-l", "-c"}, {"-c", "-l"}, {"-w", "-c", "-l"}} {
			has := func(f string) bool {
				for _, x := range flags {
					if x == f {
						return true
					}
				}
				return false
			}
			args := append(append([]string{}, flags...), "lettre.txt")
			if err := e.expect(nil, expected(text, has("-l"), has("-w"), has("-c"), "lettre.txt"), args...); err != nil {
				return e.withSeed(err)
			}
		}
		return nil
	}},
	{"sans fichier : lit l'entrée standard", func(e *env) error {
		text := randomText(e.rng)
		if err := e.expect(text, expected(text, false, false, false, "")); err != nil {
			return e.withSeed(fmt.Errorf("%v (le texte est envoyé sur l'entrée standard)", err))
		}
		text = randomText(e.rng)
		if err := e.expect(text, expected(text, false, true, false, ""), "-w"); err != nil {
			return e.withSeed(fmt.Errorf("%v (le texte est envoyé sur l'entrée standard)", err))
		}
		return nil
	}},
	{"les cas limites : fichier vide, pas de retour à la ligne final, lignes vides", func(e *env) error {
		cases := []struct{ name, text, why string }{
			{"vide.txt", "", "un fichier vide"},
			{"sans-fin.txt", "un deux\ntrois", "la dernière ligne n'a pas de retour à la ligne : comme le vrai wc, on compte les \\n"},
			{"sauts.txt", "\n\n\n", "trois lignes vides"},
			{"blancs.txt", "  \t \n   ", "que des espaces et une tabulation : aucun mot"},
		}
		for _, c := range cases {
			e.write(c.name, []byte(c.text))
			if err := e.expect(nil, expected([]byte(c.text), false, false, false, c.name), c.name); err != nil {
				return fmt.Errorf("%v\n%s, contenu %q.", err, c.why, c.text)
			}
		}
		return nil
	}},
	{"une ligne de plus de 64 Ko", func(e *env) error {
		var b strings.Builder
		for b.Len() < 200_000 {
			b.WriteString("joyeux noel ")
		}
		b.WriteString("\nfin\n")
		text := []byte(b.String())
		e.write("longue.txt", text)
		if err := e.expect(nil, expected(text, false, false, false, "longue.txt"), "longue.txt"); err != nil {
			return fmt.Errorf("%v\nLa première ligne fait %d octets.", err, len(text)-5)
		}
		return nil
	}},
	{"un fichier introuvable : un message d'erreur et un code de sortie non nul", func(e *env) error {
		res, err := e.run(nil, "introuvable.txt")
		if err != nil {
			return err
		}
		switch {
		case strings.Contains(res.stderr, "panic:") || strings.Contains(res.stderr, "goroutine "):
			return fmt.Errorf("`wc introuvable.txt` : le programme a planté (panic). Affiche plutôt un message clair.\n%s", short(res.stderr))
		case res.code == 0:
			return errors.New("`wc introuvable.txt` : code de sortie 0. Un programme qui échoue doit le signaler avec un code non nul.")
		case strings.TrimSpace(res.stderr) == "":
			return errors.New("`wc introuvable.txt` : aucun message sur la sortie d'erreur (os.Stderr).")
		}
		return nil
	}},
}

const compileTest = "le programme compile"

func main() {
	os.Exit(run())
}

func run() int {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "Usage: go run checker.go <solution-dir>")
		return 2
	}
	solution := os.Args[1]

	seed := time.Now().UnixNano() % 1_000_000_000
	if s := os.Getenv("SEED"); s != "" {
		v, err := strconv.ParseInt(s, 10, 64)
		if err != nil {
			fmt.Fprintln(os.Stderr, "SEED doit être un nombre.")
			return 2
		}
		seed = v
	}

	work, err := os.MkdirTemp("", "aos-day04-")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(work)
	data := filepath.Join(work, "data")
	if err := os.MkdirAll(data, 0o755); err != nil {
		panic(err)
	}

	passed, failed, skipped := 0, 0, 0
	report := func(name string, err error) {
		if err != nil {
			failed++
			fmt.Printf("✖ %s\n", name)
			for _, line := range strings.Split(err.Error(), "\n") {
				fmt.Printf("  %s\n", line)
			}
			return
		}
		passed++
		fmt.Printf("✔ %s\n", name)
	}

	bin, err := build(solution, work)
	report(compileTest, err)
	e := &env{bin: bin, dir: data, seed: seed, rng: rand.New(rand.NewSource(seed))}
	for _, t := range tests {
		if bin == "" {
			skipped++
			fmt.Printf("﹣ %s # SKIP le programme ne compile pas\n", t.name)
			continue
		}
		report(t.name, t.run(e))
	}

	fmt.Printf("ℹ tests %d\n", len(tests)+1)
	fmt.Printf("ℹ pass %d\n", passed)
	fmt.Printf("ℹ fail %d\n", failed)
	fmt.Printf("ℹ skipped %d\n", skipped)
	if failed > 0 || skipped > 0 {
		return 1
	}
	return 0
}
