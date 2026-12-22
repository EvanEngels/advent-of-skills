// Pour essayer : node demarrer.mjs
import { creerServeur } from './serveur.mjs';

creerServeur().listen(3000, () => console.log('http://localhost:3000/jouets'));
