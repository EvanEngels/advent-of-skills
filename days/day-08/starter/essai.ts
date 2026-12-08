// Un essai à la main : npm run essai
// Ce fichier n'est pas testé, tu peux le modifier comme tu veux.
import { lireCommande } from './commande.ts'

const lettres = [
  '{"id": "C-1", "enfant": "Léa", "jouets": [{"nom": "lego", "quantite": 2}], "livraison": {"mode": "traineau", "adresse": "1 rue des Sapins"}}',
  '{"id": "C-2", "enfant": "Hugo", "jouets": [{"nom": "luge", "quantite": 1}, {"nom": "livre", "quantite": 3}], "livraison": {"mode": "cheminee", "adresse": "2 allée des Rennes", "etage": 4}, "note": "a été très sage"}',
  '{"id": "C-3", "enfant": "Inès", "jouets": [{"nom": "puzzle", "quantite": 1}], "livraison": {"mode": "retrait", "atelier": "nord"}}',
  '{"id": "", "enfant": "Noé", "jouets": [{"nom": "vélo", "quantite": 0}], "livraison": {"mode": "avion"}}',
  '{"enfant": "Zoé", "jouets": []}',
  '["lego", "vélo"]',
]

for (const texte of lettres) {
  const donnees: unknown = JSON.parse(texte)
  console.log(JSON.stringify(lireCommande(donnees)))
}
