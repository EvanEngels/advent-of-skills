package usine

// Tes propres tests : lance-les avec « go test » (et « go test -race » pour traquer les data races).
// Ils restent chez toi : les tests du jour ont les leurs.

import (
	"context"
	"strings"
	"testing"
)

func TestExemple(t *testing.T) {
	commandes := []string{"luge", "vélo", "toupie"}
	jouets, err := Fabrique(context.Background(), commandes, 2, func(ctx context.Context, c string) (string, error) {
		return strings.ToUpper(c), nil
	})
	if err != nil {
		t.Fatalf("erreur inattendue : %v", err)
	}
	want := []string{"LUGE", "VÉLO", "TOUPIE"}
	for i := range want {
		if i >= len(jouets) || jouets[i] != want[i] {
			t.Fatalf("jouets = %q, il fallait %q", jouets, want)
		}
	}
}
