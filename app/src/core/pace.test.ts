import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paceOf, stateAt, toWatch } from './pace.ts';
import { seedCategories, seedSpends } from './seed.ts';

test('the month line compares the share of money spent with the share of the month gone, day by day', () => {
  const p = paceOf(seedCategories, seedSpends, new Date('2026-12-26T19:30:00'));
  assert.equal(Math.round(p.spent * 100), 76);
  assert.equal(Math.round(p.gone * 100), 83);
  assert.equal(p.state, 'on');
  assert.equal(p.at.length, p.spent0.length);
  assert.equal(p.at.length, 27);
  assert.equal(p.spent0[0], 0);
  assert.ok(p.spent0.every((x, i) => !i || x >= p.spent0[i - 1]));
  assert.ok(p.at.every((x, i) => !i || x > p.at[i - 1]));
  assert.equal(p.spent0.at(-1), p.spent);
});

test('groceries on the 1st are fine, half the money by the 8th is fast, and past the limit is over', () => {
  assert.equal(stateAt(2400 / 17500, 0.01), 'on');
  assert.equal(stateAt(0.5, 0.24), 'fast');
  assert.equal(stateAt(1.03, 0.9), 'over');
  assert.equal(paceOf([], [], new Date('2026-12-28T10:00:00')).spent, 0);
});

test('the sentence over the month line names the budget that is furthest over, or the one with the least left', () => {
  const now = new Date('2026-12-26T19:30:00');
  const calm = toWatch(seedCategories, seedSpends, now);
  assert.equal(calm.over, 0);
  assert.equal(calm.low?.id, 'food');
  const big = (id: string, categoryId: string, amount: number) => ({ id, at: '2026-12-20T10:00:00', merchant: 'x', amount, categoryId, source: 'sms' as const });
  const late = toWatch(seedCategories, [...seedSpends, big('a', 'food', 5000), big('b', 'shopping', 30000)], now);
  assert.equal(late.most?.id, 'shopping');
  assert.ok(late.over > 20000);
  assert.deepEqual(toWatch([], [], now), { low: undefined, most: undefined, over: 0 });
});
