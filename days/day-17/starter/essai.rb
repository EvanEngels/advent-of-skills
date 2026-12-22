# Pour essayer : ruby essai.rb
require_relative 'carnet'

carnet = Carnet.new([
  { nom: 'Comète', equipe: 'avant', vitesse: 72 },
  { nom: 'Tornade', equipe: 'avant', vitesse: 65 },
  { nom: 'Éclair', equipe: 'arrière', vitesse: 72 },
  { nom: 'Danseur', equipe: 'arrière', vitesse: 58 }
])

p carnet.plus_rapides(2)
p carnet.par_equipe
p carnet.vitesse_moyenne
puts carnet.filtrer { |r| r[:vitesse] > 60 }.resume
