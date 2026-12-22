// Hosts the participant's server in its own process, on a free port, and sends the port back.
import { pathToFileURL } from 'node:url';

const module = await import(pathToFileURL(process.argv[2]).href);
if (typeof module.creerServeur !== 'function') {
  process.send({ erreur: 'serveur.mjs n\'exporte pas de fonction creerServeur()' });
} else {
  const serveur = module.creerServeur();
  if (typeof serveur?.listen !== 'function') process.send({ erreur: 'creerServeur() doit renvoyer un serveur http (http.createServer(…))' });
  else serveur.listen(0, '127.0.0.1', () => process.send({ port: serveur.address().port }));
}
