// Un essai à la main : node essai.mjs
// Ce fichier n'est pas testé, ajoute les exemples que tu veux.
import { CODE_POSTAL, HEURE, PLAQUE, COULEUR, DATE, HASHTAG } from './regex.mjs'

const essais = {
  CODE_POSTAL: [CODE_POSTAL, ['75001', '00123', '7500', '2A004']],
  HEURE: [HEURE, ['09:30', '23:59', '24:00', '9:30']],
  PLAQUE: [PLAQUE, ['AB-123-CD', 'IB-123-CD', 'ab-123-cd']],
  COULEUR: [COULEUR, ['#fff', '#C0FFEE', '#ffff', 'fff']],
  DATE: [DATE, ['24/12/2026', '32/12/2026', '1/12/2026']],
}

for (const [nom, [regex, exemples]] of Object.entries(essais)) {
  console.log(nom)
  for (const exemple of exemples) {
    console.log(`  ${regex.test(exemple) ? '✔' : '✖'} ${exemple}`)
  }
}

console.log('DATE.exec("24/12/2026").groups :', DATE.exec('24/12/2026')?.groups)
console.log('HASHTAG :', 'Joyeux #Noël à tous ! #fêtes_2026'.match(HASHTAG))
