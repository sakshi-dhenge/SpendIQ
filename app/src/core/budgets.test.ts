import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstBudgets, goalEachMonth, guessed, truerBudgets } from './budgets.ts';
import { seedCategories } from './seed.ts';
import type { Spend } from './types.ts';

const now = new Date('2026-12-27T14:00:00');
const paid = (daysAgo: number, categoryId: string, amount: number, repeats = false): Spend =>
  ({ id: `${daysAgo}-${categoryId}`, at: new Date(now.getTime() - daysAgo * 86_400_000).toISOString(), merchant: 'x', amount, categoryId, source: 'sms', repeats });
const limits = (spends: Spend[], month: Partial<Parameters<typeof firstBudgets>[2]> = {}) =>
  firstBudgets(seedCategories, spends, { bills: 0, goal: 0, ...month }, now).map((c) => c.limit);
const total = (xs: number[]) => xs.reduce((n, x) => n + x, 0);

test('budgets nobody chose are ours, until a salary, a payment or a changed limit makes them theirs', () => {
  const l = { demo: false, profile: { monthlyPay: 0 }, spends: [] as Spend[], categories: firstBudgets(seedCategories, [], { bills: 0, goal: 0 }, now) };
  assert.equal(guessed(l), true);
  assert.equal(guessed({ ...l, demo: true }), false);
  assert.equal(guessed({ ...l, profile: { monthlyPay: 40000 } }), false);
  assert.equal(guessed({ ...l, spends: [paid(1, 'food', 200)] }), false);
  assert.equal(guessed({ ...l, categories: l.categories.map((c, i) => (i ? c : { ...c, limit: 5500 })) }), false);
});

test('four weeks of their own payments replace the defaults, and only where they show something', () => {
  const twoMonths = [paid(60, 'food', 7000), paid(20, 'food', 6900), paid(10, 'shopping', 1100), paid(5, 'food', 9000, true), paid(3, 'other', 20000)];
  assert.deepEqual(limits(twoMonths), [7000, 500, 5000, 2500]);
  assert.deepEqual(limits([paid(27, 'food', 20000), paid(1, 'food', 9000)]), [6000, 4000, 5000, 2500]);
  assert.deepEqual(limits([]), [6000, 4000, 5000, 2500]);
});

test('together they never pass what the salary leaves after bills and the goal', () => {
  for (let pay = 12_000; pay <= 60_000; pay += 1_370) {
    const got = limits([], { pay, bills: 8_000, goal: 3_300 });
    assert.ok(total(got) <= Math.max(2000, pay - 11_300), `${pay}: ${got}`);
    assert.ok(got.every((n) => n >= 500 && n % 500 === 0));
  }
  assert.deepEqual(limits([], { pay: 55_000, bills: 13_850, goal: 10_825 }), [6000, 4000, 5000, 2500], 'room to spare never raises them');
  assert.deepEqual(limits([], { pay: 10_000, bills: 12_000 }), [500, 500, 500, 500]);
  assert.deepEqual(limits([], { pay: 55_000, bills: 13_850, goal: 98_413 }), [6000, 4000, 5000, 2500], 'a goal no month could hold is left out');
});

test('a goal is said by the month, in whole tens, and never needs more than itself', () => {
  // Two months to go, so two payments that come to all of it.
  assert.equal(goalEachMonth({ amount: 22000, by: '2027-02-28' }, now), 11000);
  assert.equal(goalEachMonth({ amount: 3000, by: '2027-01-02' }, now), 3000);
  assert.equal(goalEachMonth({ amount: 3000 }, now), 0);
});

test('bigger budgets are offered only when two or more are over, and only those two change', () => {
  const twoOver = [paid(60, 'food', 9000), paid(20, 'food', 9000), paid(40, 'shopping', 8000), paid(10, 'shopping', 8000)];
  const next = truerBudgets(seedCategories, twoOver, now);
  assert.ok(next);
  for (const [i, k] of next.entries()) {
    if (k.id === 'food' || k.id === 'shopping') assert.ok(k.limit > seedCategories[i].limit && k.limit % 500 === 0);
    else assert.deepEqual(k, seedCategories[i]);
  }
  assert.equal(truerBudgets(seedCategories, twoOver.filter((s) => s.categoryId === 'food'), now), undefined);
  assert.equal(truerBudgets(seedCategories, [], now), undefined);
});
