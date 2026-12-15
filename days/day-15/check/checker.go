// Day 15 tests: compile the participant's usine.go with hidden Go tests (verif_test.go.txt), then run
// each test in its own process with a time limit, so a deadlock or a panic only fails its own test.
// The data race test runs from a second build, with -race.
package main

import (
	"bufio"
	"context"
	"fmt"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strings"
	"time"
)

type test struct{ fn, name string }

var tests = []test{
	{"TestVide", "aucune commande : une liste vide, sans erreur"},
	{"TestOrdre", "les jouets dans l'ordre des commandes"},
	{"TestUneFois", "chaque commande fabriquée une seule fois"},
	{"TestParallele", "les ouvriers travaillent en même temps"},
	{"TestLimite", "jamais plus de fabrications en même temps que d'ouvriers"},
	{"TestOuvriersInvalides", "moins d'un ouvrier : une erreur, sans rien fabriquer"},
	{"TestErreur", "une erreur arrête l'usine : elle est renvoyée, la suite n'est pas lancée"},
	{"TestAnnuleEnCours", "après une erreur, le contexte des fabrications en cours est annulé"},
	{"TestContexteParent", "un contexte annulé de l'extérieur arrête l'usine"},
	{"TestPasDeFuite", "Fabrique attend ses ouvriers avant de rendre la main"},
	{"TestCourses", "pas de data race (go test -race)"},
}

const compileName = "usine.go compile, avec la signature de Fabrique"

var passed, failed, skipped int

func report(name string, problem string) {
	if problem == "" {
		passed++
		fmt.Printf("✔ %s\n", name)
		return
	}
	failed++
	fmt.Printf("✖ %s\n", name)
	for _, line := range strings.Split(strings.TrimRight(problem, "\n"), "\n") {
		fmt.Printf("  %s\n", line)
	}
}

func goEnv(race bool) []string {
	env := []string{}
	for _, kv := range os.Environ() {
		if !strings.HasPrefix(kv, "GO") && !strings.HasPrefix(kv, "CGO_") {
			env = append(env, kv)
		}
	}
	env = append(env, "GOFLAGS=", "GOTOOLCHAIN=local", "GOWORK=off", "GOPROXY=off")
	if race {
		return append(env, "CGO_ENABLED=1")
	}
	return append(env, "CGO_ENABLED=0")
}

func build(dir, out string, race bool) (string, error) {
	args := []string{"test", "-c", "-o", out}
	if race {
		args = append(args, "-race")
	}
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Minute)
	defer cancel()
	cmd := exec.CommandContext(ctx, "go", args...)
	cmd.Dir, cmd.Env = dir, goEnv(race)
	b, err := cmd.CombinedOutput()
	return strings.ReplaceAll(string(b), dir+string(os.PathSeparator), ""), err
}

var location = regexp.MustCompile(`^\s+zz_verif_test\.go:\d+: `)

// run executes one test of a compiled test binary and returns "" if it passed, else what went wrong.
func run(bin, fn string) string {
	ctx, cancel := context.WithTimeout(context.Background(), 40*time.Second)
	defer cancel()
	cmd := exec.CommandContext(ctx, bin, "-test.run", "^"+fn+"$", "-test.v", "-test.count", "1", "-test.timeout", "20s")
	out, _ := cmd.CombinedOutput()
	text := string(out)
	if strings.Contains(text, "--- PASS: "+fn) && !strings.Contains(text, "--- FAIL") {
		return ""
	}
	var msgs []string
	sc := bufio.NewScanner(strings.NewReader(text))
	for sc.Scan() {
		line := sc.Text()
		if location.MatchString(line) {
			msgs = append(msgs, location.ReplaceAllString(line, ""))
		} else if len(msgs) > 0 && strings.HasPrefix(line, "        ") {
			msgs = append(msgs, strings.TrimSpace(line))
		}
	}
	switch {
	case strings.Contains(text, "WARNING: DATA RACE"):
		race := extractRace(text)
		return "Le détecteur de course a trouvé une data race : deux goroutines accèdent à la même variable,\n" +
			"et au moins l'une écrit, sans synchronisation (channel, sync.Mutex, sync.Once, sync/atomic…).\n" + race
	case strings.Contains(text, "test timed out") || ctx.Err() != nil:
		return "Le test ne se termine pas en 20 s : un ouvrier bloqué sur un channel jamais fermé, un WaitGroup qui attend " +
			"pour rien, ou un envoi que personne ne lit ?" + stackHint(text)
	case strings.Contains(text, "panic:") || strings.Contains(text, "fatal error:"):
		return "Le test s'est arrêté sur une panique :\n" + firstLines(text, "panic:", "fatal error:")
	case len(msgs) > 0:
		return strings.Join(msgs, "\n")
	default:
		return "Le test a échoué :\n" + lastLines(text, 15)
	}
}

func extractRace(text string) string {
	var keep []string
	for _, l := range strings.Split(text, "\n") {
		t := strings.TrimSpace(l)
		if strings.HasPrefix(t, "Write at") || strings.HasPrefix(t, "Read at") || strings.HasPrefix(t, "Previous write at") ||
			strings.HasPrefix(t, "Previous read at") || (strings.Contains(t, "usine.go:") && !strings.Contains(t, "zz_verif")) {
			keep = append(keep, "    "+t)
		}
		if len(keep) >= 10 {
			break
		}
	}
	return strings.Join(keep, "\n")
}

func stackHint(text string) string {
	var keep []string
	for _, l := range strings.Split(text, "\n") {
		if strings.Contains(l, "usine.go:") && !strings.Contains(l, "zz_verif") {
			keep = append(keep, "    "+strings.TrimSpace(l))
		}
		if len(keep) >= 6 {
			break
		}
	}
	if len(keep) == 0 {
		return ""
	}
	return "\nGoroutines arrêtées dans usine.go :\n" + strings.Join(keep, "\n")
}

func firstLines(text string, markers ...string) string {
	lines := strings.Split(text, "\n")
	for i, l := range lines {
		for _, m := range markers {
			if strings.Contains(l, m) {
				end := min(i+12, len(lines))
				return "    " + strings.Join(lines[i:end], "\n    ")
			}
		}
	}
	return lastLines(text, 12)
}

func lastLines(text string, n int) string {
	lines := strings.Split(strings.TrimRight(text, "\n"), "\n")
	if len(lines) > n {
		lines = lines[len(lines)-n:]
	}
	return "    " + strings.Join(lines, "\n    ")
}

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "Usage: checker <solution-dir>")
		os.Exit(2)
	}
	solution, _ := filepath.Abs(os.Args[1])
	here, _ := os.Getwd()
	work, err := os.MkdirTemp("", "day15-")
	if err != nil {
		panic(err)
	}
	defer os.RemoveAll(work)

	problem := ""
	if _, err := os.Stat(filepath.Join(solution, "usine.go")); err != nil {
		problem = "fichier usine.go introuvable dans " + solution + "."
	} else {
		files, _ := filepath.Glob(filepath.Join(solution, "*.go"))
		for _, f := range files {
			if strings.HasSuffix(f, "_test.go") {
				continue // tes propres tests restent chez toi
			}
			b, _ := os.ReadFile(f)
			_ = os.WriteFile(filepath.Join(work, filepath.Base(f)), b, 0o644)
		}
		hidden, err := os.ReadFile(filepath.Join(here, "verif_test.go.txt"))
		if err != nil {
			panic(err)
		}
		_ = os.WriteFile(filepath.Join(work, "zz_verif_test.go"), hidden, 0o644)
		_ = os.WriteFile(filepath.Join(work, "go.mod"), []byte("module usine\n\ngo 1.24\n"), 0o644)
		if out, err := build(work, filepath.Join(work, "usine.test"), false); err != nil {
			problem = "La compilation échoue. Le fichier commence par « package usine », et la signature est :\n" +
				"    func Fabrique[C, J any](ctx context.Context, commandes []C, ouvriers int,\n" +
				"        fabriquer func(context.Context, C) (J, error)) ([]J, error)\n\n" + lastLines(out, 15)
		}
	}
	report(compileName, problem)

	raceBin := filepath.Join(work, "usine-race.test")
	raceProblem := ""
	for _, t := range tests {
		if problem != "" {
			skipped++
			fmt.Printf("﹣ %s # SKIP usine.go ne compile pas\n", t.name)
			continue
		}
		if t.fn == "TestCourses" {
			if out, err := build(work, raceBin, true); err != nil {
				raceProblem = "Impossible de compiler avec -race sur cette machine (il faut cgo et un compilateur C) :\n" +
					lastLines(out, 8) + "\nLance les tests avec Docker, sans --native."
			}
			if raceProblem != "" {
				report(t.name, raceProblem)
				continue
			}
			report(t.name, run(raceBin, t.fn))
			continue
		}
		report(t.name, run(filepath.Join(work, "usine.test"), t.fn))
	}

	fmt.Printf("ℹ tests %d\n", len(tests)+1)
	fmt.Printf("ℹ pass %d\n", passed)
	fmt.Printf("ℹ fail %d\n", failed)
	fmt.Printf("ℹ skipped %d\n", skipped)
	if failed > 0 || skipped > 0 {
		os.Exit(1)
	}
}
