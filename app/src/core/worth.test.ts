import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyBook, notice, remove, tell } from './about.ts';
import { noticedFrom } from './aboutNotice.ts';
import { isWorthIt } from './worth.ts';

const NOW = new Date('2026-12-20T19:00:00');
const said = (subject: string, worth: boolean, n: number) => Array.from({ length: n }, (_, i) => ({ subject, worth, at: `2026-12-1${i}T08:00:00` }));
const book = (verdicts: ReturnType<typeof said>) => notice(emptyBook, noticedFrom({ spends: [], skips: [], categories: [], verdicts }, NOW), NOW);

test('something is left alone only after they said it was worth it three times', () => {
  assert.equal(isWorthIt(book(said('Biryani', true, 2)), 'Biryani', NOW), false);
  assert.equal(isWorthIt(book(said('Biryani', true, 3)), 'Chicken biryani', NOW), true);
  assert.equal(isWorthIt(book(said('Biryani', false, 3)), 'Biryani', NOW), false);
  assert.equal(isWorthIt(book(said('Biryani', true, 3)), 'Shoes', NOW), false);
});

test('the closest answer wins, and a removed one is not used', () => {
  const both = book([...said('Biryani', true, 3), ...said('Late-night biryani', false, 3)]);
  assert.equal(isWorthIt(both, 'Late-night biryani', NOW), false);
  assert.equal(isWorthIt(remove(book(said('Biryani', true, 3)), 'worth:biryani'), 'Biryani', NOW), false);
  assert.equal(isWorthIt(tell(emptyBook, [{ key: 'worth', subject: 'biryani', value: 'yes' }], 'chose', NOW), 'Biryani', NOW), true);
});
