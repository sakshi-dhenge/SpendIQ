import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paceOf, stateAt } from './pace.ts';
import { seedCategories, seedSpends } from './seed.ts';

test('the share of the money that is spent is held against the share of the month that is gone', () => {
  const p = paceOf(seedCategories, seedSpends, new Date('2026-12-26T19:30:00'));
  assert.equal(Math.round(p.spent * 100), 76);
  assert.equal(Math.round(p.gone * 100), 83);
  assert.equal(p.state, 'on');
});

test('groceries on the 1st are fine, half the money by the 8th is fast, and past the limit is over', () => {
  assert.equal(stateAt(2400 / 17500, 0.01), 'on');
  assert.equal(stateAt(0.5, 0.24), 'fast');
  assert.equal(stateAt(1.03, 0.9), 'over');
  assert.equal(paceOf([], [], new Date('2026-12-28T10:00:00')).spent, 0);
});
