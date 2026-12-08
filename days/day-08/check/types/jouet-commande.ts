import type { Commande, Jouet } from './commande.js'

export const jouet: Jouet = { nom: 'lego', quantite: 2 }
export const commande: Commande = {
  id: 'C-1',
  enfant: 'Léa',
  jouets: [jouet, { nom: 'vélo', quantite: 1 }],
  livraison: { mode: 'traineau', adresse: '1 rue des Sapins' },
}
export const quantites: number[] = commande.jouets.map((j) => j.quantite)
export const noms: string[] = commande.jouets.map((j) => j.nom)
export const qui: string = commande.enfant + commande.id

// @ts-expect-error la quantité d'un jouet est un nombre
export const quantiteTexte: Jouet = { nom: 'lego', quantite: '2' }
// @ts-expect-error un jouet a toujours un nom
export const sansNom: Jouet = { quantite: 2 }
// @ts-expect-error une commande a toujours une livraison
export const sansLivraison: Commande = { id: 'C-1', enfant: 'Léa', jouets: [jouet] }
// @ts-expect-error le prénom de l'enfant est une chaîne
export const enfantNombre: Commande = { ...commande, enfant: 42 }
// @ts-expect-error les jouets sont une liste de Jouet, pas de chaînes
export const jouetsTexte: Commande = { ...commande, jouets: ['lego'] }
