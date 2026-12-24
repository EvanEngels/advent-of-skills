// Jour 24 — le grand sapin. Les règles exactes sont dans le README.

/** Un générateur pseudo-aléatoire (mulberry32) : la même graine donne toujours la même suite de nombres entre 0 et 1. */
function hasard(graine) {
  let etat = graine >>> 0;
  return () => {
    etat = (etat + 0x6d2b79f5) >>> 0;
    let t = Math.imul(etat ^ (etat >>> 15), 1 | etat);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sapin({ etages = 5, boules = 24, graine = 24, message = 'Joyeux Noël' } = {}) {
  const alea = hasard(graine); // alea() donne le nombre suivant

  // TODO : les étages, le tronc, l'étoile, les boules et le message.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500" role="img">
<rect width="400" height="500" fill="#0b1d3a"/>
<polygon class="etage" points="200,100 280,220 120,220" fill="#14663a"/>
</svg>
`;
}
