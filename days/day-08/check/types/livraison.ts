import type { Livraison } from './commande.js'

export function decrire(l: Livraison): string {
  switch (l.mode) {
    case 'traineau':
      return l.adresse
    case 'cheminee':
      return `${l.adresse}, étage ${l.etage.toFixed(0)}`
    case 'retrait':
      return l.atelier === 'nord' ? 'atelier nord' : 'atelier sud'
    default: {
      const jamais: never = l
      return jamais
    }
  }
}
export const traineau: Livraison = { mode: 'traineau', adresse: '1 rue des Sapins' }
export const cheminee: Livraison = { mode: 'cheminee', adresse: '2 rue des Rennes', etage: 3 }
export const retrait: Livraison = { mode: 'retrait', atelier: 'sud' }

// @ts-expect-error il n'y a que trois modes de livraison
export const avion: Livraison = { mode: 'avion', adresse: '1 rue des Sapins' }
// @ts-expect-error une livraison par la cheminée a besoin d'un étage
export const sansEtage: Livraison = { mode: 'cheminee', adresse: '2 rue des Rennes' }
// @ts-expect-error le retrait se fait à l'atelier nord ou sud, pas ailleurs
export const est: Livraison = { mode: 'retrait', atelier: 'est' }
// @ts-expect-error le traîneau livre à une adresse, pas à un atelier
export const melange: Livraison = { mode: 'traineau', atelier: 'nord' }

export function etage(l: Livraison): number {
  // @ts-expect-error l'étage n'existe que pour la cheminée : il faut vérifier le mode avant de le lire
  return l.etage
}
