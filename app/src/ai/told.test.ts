import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Tell } from '../core/about.ts';
import { DEMO_NOW, seedCategories } from '../core/seed.ts';
import { checkTold } from './told.ts';

const NOW = new Date(DEMO_NOW);

test('what the model says they told is kept only when they said it', () => {
  const told: Tell[] = [{ key: 'bill', subject: 'family', value: { amount: 10000 } }, { key: 'worth', subject: 'gym', value: 'yes' }, { key: 'goal', value: { name: 'Goa', amount: 22000, by: '2027-02-28' } }, { key: 'pay', value: 90000 }, { key: 'worth', subject: 'Netflix', value: 'no' }];
  const heard = 'Ghar par das hazaar jaata hai. February mein Goa, baees hazaar chahiye. Aur gym mat chhedna.';
  assert.deepEqual(checkTold(told, heard, NOW, seedCategories), told.slice(0, 3));
  assert.deepEqual(checkTold([{ key: 'splits', subject: 'groceries', value: 4 }, { key: 'splits', subject: 'groceries', value: 7 }], 'I share groceries with three friends', NOW, seedCategories).map((t) => t.value), [4]);
});
