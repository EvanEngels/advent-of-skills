// Jour 8 — les commandes de l'atelier. Les règles exactes sont dans le README du jour.

// TODO : un jouet a un nom et une quantité.
export type Jouet = unknown

// TODO : trois modes de livraison, chacun avec ses propres champs.
export type Livraison = unknown

// TODO : un id, un enfant, des jouets et une livraison.
export type Commande = unknown

// TODO : soit une valeur de type T, soit une liste d'erreurs.
export type Resultat<T> = unknown

export function lireCommande(donnees: unknown): Resultat<Commande> {
  // TODO : vérifier chaque champ de `donnees`, puis construire la commande.
  return { ok: false, erreurs: ['lireCommande : pas encore écrite'] }
}
