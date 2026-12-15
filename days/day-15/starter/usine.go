// Jour 15 — l'usine des lutins : un pool de goroutines qui fabrique les commandes en parallèle.
package usine

import (
	"context"
	"errors"
)

// Fabrique applique fabriquer à chaque commande, avec au plus `ouvriers` fabrications en même temps,
// et renvoie les jouets dans l'ordre des commandes. Les règles exactes sont dans le README.
func Fabrique[C, J any](ctx context.Context, commandes []C, ouvriers int, fabriquer func(context.Context, C) (J, error)) ([]J, error) {
	// TODO : vérifier ouvriers.
	// TODO : lancer les ouvriers (des goroutines) qui lisent les commandes à faire dans un channel.
	// TODO : distribuer les commandes, puis attendre les ouvriers (sync.WaitGroup).
	// TODO : à la première erreur, arrêter l'usine (context.WithCancel).
	return nil, errors.New("pas encore écrit")
}
