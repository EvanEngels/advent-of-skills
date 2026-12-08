import { lireCommande } from './commande.js'
import type { Commande, Resultat } from './commande.js'

export function resumer(r: Resultat<Commande>): string {
  if (r.ok) {
    // @ts-expect-error une commande acceptée n'a pas de liste d'erreurs
    r.erreurs
    return r.valeur.enfant
  }
  // @ts-expect-error une commande refusée n'a pas de valeur
  r.valeur
  return r.erreurs.join(', ')
}
export const nombre: Resultat<number> = { ok: true, valeur: 3 }
export const refus: Resultat<number> = { ok: false, erreurs: ['id : manquant'] }

// @ts-expect-error ok: true va avec une valeur, pas avec des erreurs
export const melange: Resultat<number> = { ok: true, erreurs: [] }
// @ts-expect-error la valeur a le type demandé : Resultat<number> contient un nombre
export const mauvaisType: Resultat<number> = { ok: true, valeur: 'trois' }

// lireCommande accepte n'importe quelle donnée et renvoie un Resultat<Commande>.
export const r1: Resultat<Commande> = lireCommande(JSON.parse('{}'))
export const r2: Resultat<Commande> = lireCommande(42)
export const r3: Resultat<Commande> = lireCommande(null)
export const r4: Resultat<Commande> = lireCommande(['lego'])
