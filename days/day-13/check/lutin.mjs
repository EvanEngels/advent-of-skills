/**
 * Jour 13 — le module de Lutin Comptable.
 * Ne le modifie pas : les tests utilisent leur propre copie. Ton travail, c'est lutin.test.mjs.
 */

/**
 * Le tarif d'envoi d'un paquet, en euros :
 * - jusqu'à 1 kg compris : 2 € ;
 * - jusqu'à 5 kg compris : 5 € ;
 * - au-delà : 1,50 € par kilo entamé (5,2 kg → 6 kilos entamés → 9 €).
 * Un poids qui n'est pas un nombre fini strictement positif lève une RangeError.
 */
export function tarif(poids) {
  if (typeof poids !== 'number' || !Number.isFinite(poids) || poids <= 0) {
    throw new RangeError(`poids invalide : ${String(poids)}`);
  }
  if (poids <= 1) return 2;
  if (poids <= 5) return 5;
  return Math.ceil(poids) * 1.5;
}

/**
 * Un enfant est sage s'il a fait au moins autant de bonnes actions que de bêtises.
 */
export function estSage({ bonnesActions, betises }) {
  return bonnesActions >= betises;
}

/**
 * Trie les lettres ({ prenom, ville }) par ville, puis par prénom dans une même ville,
 * dans l'ordre alphabétique français : « Écosse » se range avant « Finlande ».
 * Renvoie un nouveau tableau : celui reçu n'est pas modifié.
 */
export function trierLettres(lettres) {
  return [...lettres].sort((a, b) => a.ville.localeCompare(b.ville, 'fr') || a.prenom.localeCompare(b.prenom, 'fr'));
}

/**
 * Compte les cadeaux demandés dans les lettres ({ cadeau }) : { nom du cadeau: nombre de demandes }.
 * Les noms ne tiennent compte ni des majuscules ni des espaces autour : « Vélo » et « vélo  » sont
 * le même cadeau, compté sous le nom « vélo ». Une liste vide donne {}.
 */
export function compterCadeaux(lettres) {
  const compte = {};
  for (const { cadeau } of lettres) {
    const nom = cadeau.trim().toLowerCase();
    compte[nom] = (compte[nom] ?? 0) + 1;
  }
  return compte;
}
