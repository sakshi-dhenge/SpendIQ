import assert from 'node:assert/strict';
import { test } from 'node:test';
import { goalIcon } from './goalIcon.ts';

test('any goal gets a fitting picture, in three languages, and an unknown one gets the target', () => {
  for (const [name, icon] of [['Goa trip', 'plane'], ['New phone', 'phone'], ['Didi’s wedding', 'heart'], ['Emergency fund', 'shield'], ['Royal Enfield', 'bike'], ['नया फ़ोन', 'phone'], ['ताईचं लग्न', 'heart'], ['Scarf', 'target']] as const) assert.equal(goalIcon(name), icon, name);
});
