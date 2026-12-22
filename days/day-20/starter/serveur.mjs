// Jour 20 — l'API de l'atelier. Les règles exactes sont dans le README.
import http from 'node:http';

export function creerServeur() {
  const jouets = new Map(); // id → jouet. Tout est en mémoire, propre à ce serveur.

  return http.createServer((req, res) => {
    // TODO : trouver la route, lire le corps, valider, répondre.
    res.writeHead(501, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ erreur: 'Pas encore écrit' }));
  });
}
