// Jour 13 — les tests de lutin.mjs. Lance-les avec : node --test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tarif, estSage, trierLettres, compterCadeaux } from './lutin.mjs';

test('tarif : un petit paquet coûte 2 €', () => {
  assert.equal(tarif(0.5), 2);
});

// TODO : les autres règles de tarif, et surtout ses limites (1 kg pile ? 5 kg pile ? 0 kg ?).
// TODO : estSage, trierLettres, compterCadeaux. Les règles exactes sont dans le README et dans lutin.mjs.
