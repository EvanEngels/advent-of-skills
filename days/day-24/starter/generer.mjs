// Pour créer ton image : node generer.mjs, puis ouvre sapin.svg dans ton navigateur.
import { writeFileSync } from 'node:fs';
import { sapin } from './sapin.mjs';

writeFileSync('sapin.svg', sapin({ etages: 5, boules: 24, graine: 24, message: 'Joyeux Noël' }));
console.log('sapin.svg est prêt');
