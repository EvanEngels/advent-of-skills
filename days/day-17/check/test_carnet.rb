# frozen_string_literal: true

# Day 17 tests: load the participant's carnet.rb and check Carnet, on fixed and random herds.
require 'timeout'

class Echec < StandardError; end

def attends(quoi, obtenu, voulu)
  return if obtenu == voulu

  raise Echec, "#{quoi}\n  obtenu  : #{obtenu.inspect}\n  attendu : #{voulu.inspect}"
end

def renne(nom, equipe, vitesse)
  { nom: nom, equipe: equipe, vitesse: vitesse }
end

RENNES = [
  renne('Tornade', 'avant', 65), renne('Comète', 'avant', 72), renne('Danseur', 'arrière', 58),
  renne('Furie', 'milieu', 65), renne('Cupidon', 'arrière', 72), renne('Rodolphe', 'avant', 80),
  renne('Éclair', 'milieu', 61)
].each(&:freeze).freeze

def t_each
  vus = []
  Carnet.new(RENNES).each { |r| vus << r }
  attends('each donne chaque renne au bloc, dans l\'ordre du tableau reçu', vus, RENNES)
  e = Carnet.new(RENNES).each
  raise Echec, "each sans bloc doit renvoyer un Enumerator, pas #{e.class}" unless e.is_a?(Enumerator)

  attends('each sans bloc, puis next', e.next, RENNES.first)
end

def t_enumerable
  raise Echec, 'Carnet n\'inclut pas le module Enumerable' unless Carnet.include?(Enumerable)

  c = Carnet.new(RENNES)
  attends('carnet.map { |r| r[:nom] }', c.map { |r| r[:nom] }, RENNES.map { |r| r[:nom] })
  attends('carnet.count { |r| r[:vitesse] > 64 }', c.count { |r| r[:vitesse] > 64 }, 5)
  attends('carnet.min_by { |r| r[:vitesse] }', c.min_by { |r| r[:vitesse] }, RENNES[2])
end

def t_rapides
  c = Carnet.new(RENNES)
  attends('plus_rapides(3) : à vitesse égale, par ordre alphabétique', c.plus_rapides(3), %w[Rodolphe Comète Cupidon])
  attends('plus_rapides(5)', c.plus_rapides(5), %w[Rodolphe Comète Cupidon Furie Tornade])
  attends('plus_rapides(0)', c.plus_rapides(0), [])
  attends('plus_rapides(100) sur 7 rennes', c.plus_rapides(100).size, 7)
end

def t_equipes
  obtenu = Carnet.new(RENNES).par_equipe
  voulu = { 'arrière' => %w[Cupidon Danseur], 'avant' => %w[Comète Rodolphe Tornade], 'milieu' => %w[Furie Éclair] }
  attends('par_equipe', obtenu, voulu)
  attends('par_equipe : les équipes dans l\'ordre alphabétique', obtenu.keys, voulu.keys)
end

def t_moyenne
  attends('vitesse_moyenne, arrondie à une décimale', Carnet.new(RENNES).vitesse_moyenne,
          { 'avant' => 72.3, 'arrière' => 65.0, 'milieu' => 63.0 })
  attends('vitesse_moyenne de 60 et 61', Carnet.new([renne('A', 'x', 60), renne('B', 'x', 61)]).vitesse_moyenne, { 'x' => 60.5 })
end

def t_filtrer
  c = Carnet.new(RENNES)
  f = c.filtrer { |r| r[:equipe] == 'avant' }
  raise Echec, "filtrer doit renvoyer un Carnet, pas #{f.class}" unless f.is_a?(Carnet)

  noms = []
  f.each { |r| noms << r[:nom] }
  attends('filtrer { équipe avant }', noms, %w[Tornade Comète Rodolphe])
  attends('filtrer puis filtrer puis plus_rapides',
          c.filtrer { |r| r[:vitesse] > 60 }.filtrer { |r| r[:equipe] == 'milieu' }.plus_rapides(9), %w[Furie Éclair])
  reste = []
  c.each { |r| reste << r }
  attends('le carnet de départ, après filtrer', reste, RENNES)
end

def t_resume
  attends('resume', Carnet.new(RENNES).resume, '7 rennes, 3 équipes, le plus rapide : Rodolphe')
  attends('resume avec un seul renne : au singulier', Carnet.new([RENNES[0]]).resume, '1 renne, 1 équipe, le plus rapide : Tornade')
  attends('resume, deux rennes de la même équipe', Carnet.new(RENNES.first(2)).resume, '2 rennes, 1 équipe, le plus rapide : Comète')
end

def t_vide
  c = Carnet.new([])
  attends('plus_rapides(3) sans renne', c.plus_rapides(3), [])
  attends('par_equipe sans renne', c.par_equipe, {})
  attends('vitesse_moyenne sans renne', c.vitesse_moyenne, {})
  attends('resume sans renne', c.resume, 'Aucun renne')
end

def t_hasard
  graine = (ENV['SEED'] || rand(1..999_999)).to_i
  rng = Random.new(graine)
  40.times do
    noms = ('a'..'z').to_a.product(('a'..'z').to_a).map(&:join).sample(rng.rand(2..40), random: rng)
    troupe = noms.map { |n| renne(n, %w[nord sud est ouest].sample(random: rng), rng.rand(50..60)).freeze }.freeze
    c = Carnet.new(troupe)
    ordre = troupe.sort { |a, b| [b[:vitesse], a[:nom]] <=> [a[:vitesse], b[:nom]] }.map { |r| r[:nom] }
    n = rng.rand(1..noms.size)
    attends("plus_rapides(#{n})", c.plus_rapides(n), ordre.take(n))
    equipes = {}
    troupe.map { |r| r[:equipe] }.uniq.sort.each { |e| equipes[e] = troupe.select { |r| r[:equipe] == e } }
    attends('par_equipe', c.par_equipe, equipes.transform_values { |rs| rs.map { |r| r[:nom] }.sort })
    attends('vitesse_moyenne', c.vitesse_moyenne, equipes.transform_values { |rs| (rs.sum { |r| r[:vitesse] } / rs.size.to_f).round(1) })
  end
rescue Echec => e
  raise Echec, "#{e.message}\nPour rejouer : SEED=#{graine} ./scripts/check.sh 17 <ton-login> --native"
end

TESTS = {
  'each : chaque renne au bloc, un Enumerator sans bloc' => :t_each,
  'Enumerable : map, count, min_by marchent sur le carnet' => :t_enumerable,
  'plus_rapides : par vitesse, puis par nom' => :t_rapides,
  'par_equipe : équipes et noms triés' => :t_equipes,
  'vitesse_moyenne : une décimale' => :t_moyenne,
  'filtrer : un nouveau Carnet, sans toucher au premier' => :t_filtrer,
  'resume : une phrase, au singulier ou au pluriel' => :t_resume,
  'un carnet vide' => :t_vide,
  '40 troupeaux aléatoires' => :t_hasard
}.freeze
CHARGE = 'carnet.rb se charge et définit Carnet'

sortie = $stdout.dup
$stdout = File.open(File::NULL, 'w') # what the participant prints is dropped
bilan = { pass: 0, fail: 0, skipped: 0 }
juge = lambda do |nom, bloc|
  Timeout.timeout(10) { bloc.call }
  bilan[:pass] += 1
  sortie.puts "✔ #{nom}"
  true
rescue Exception => e # rubocop:disable Lint/RescueException
  bilan[:fail] += 1
  sortie.puts "✖ #{nom}"
  message = e.is_a?(Echec) ? e.message : "#{e.class} : #{e.message}"
  message = 'le test tourne encore après 10 s' if e.is_a?(Timeout::Error)
  ou = e.is_a?(Echec) ? nil : e.backtrace&.find { |l| l.include?('carnet.rb:') && !l.include?('test_carnet') }
  message.lines.first(12).each { |l| sortie.puts "  #{l.chomp}" }
  sortie.puts "  (carnet.rb, ligne #{ou[/carnet\.rb:(\d+)/, 1]})" if ou
  false
end

charge = juge.call(CHARGE, lambda {
  chemin = File.join(File.expand_path(ARGV.fetch(0)), 'carnet.rb')
  raise Echec, 'fichier carnet.rb introuvable' unless File.file?(chemin)

  require chemin
  raise Echec, 'pas de classe Carnet dans carnet.rb' unless Object.const_defined?(:Carnet) && Carnet.is_a?(Class)
})
TESTS.each do |nom, methode|
  if charge
    juge.call(nom, -> { send(methode) })
  else
    bilan[:skipped] += 1
    sortie.puts "﹣ #{nom} # SKIP carnet.rb ne se charge pas"
  end
end
sortie.puts "ℹ tests #{TESTS.size + 1}"
bilan.each { |k, v| sortie.puts "ℹ #{k} #{v}" }
sortie.flush
exit!(bilan[:fail].zero? && bilan[:skipped].zero? ? 0 : 1)
