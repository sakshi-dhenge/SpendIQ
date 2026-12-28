import assert from 'node:assert/strict';
import { test } from 'node:test';
import { budgetState } from './money.ts';
import { isShort, monthsOf, stoodOut, thanBefore } from './months.ts';
import { DEMO_NOW, seedCategories, seedSkips, seedSpends } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import type { Spend } from './types.ts';
import { splitOf } from './where.ts';

const NOW = new Date(DEMO_NOW);
const paid = (at: string, amount: number, over: Partial<Spend> = {}): Spend => ({ id: `${at}-${amount}`, at: `${at}T12:30:00`, merchant: 'Swiggy', categoryId: 'food', amount, source: 'sms', ...over });
/** One payment a day from `from`, for `days` days. */
const daily = (month: string, from: number, days: number, amount: number) => Array.from({ length: days }, (_, i) => paid(`${month}-${String(from + i).padStart(2, '0')}`, amount));

test('each month has the total its own page shows, newest first', () => {
  const spends = [...earlierSpends, ...seedSpends];
  const months = monthsOf(spends, NOW);
  assert.deepEqual(months.map((m) => [m.back, m.at.getMonth(), m.spent]), [[0, 11, 14_260], [1, 10, 15_779], [2, 9, 11_429]]);
  for (const m of months) assert.equal(m.spent, splitOf(spends, seedCategories, m.at).reduce((n, r) => n + r.total, 0));
  assert.deepEqual(months.map((m) => m.whole), [false, true, true]);
  assert.equal(thanBefore(months, 1), 4350);
  assert.equal(thanBefore(months, 0), undefined, 'a month that isn’t over is never held against a whole one');
  assert.equal(thanBefore(months, 2), undefined, 'nothing is known before October');
});

test('only this month’s bar turns amber, and only when its budget is low or over', () => {
  const months = monthsOf([...earlierSpends, ...seedSpends], NOW);
  const short = (limit: number, spent: number) => months.map((m) => isShort(m, budgetState(limit, spent, NOW).tone));
  assert.deepEqual(short(9500, 8791), [true, false, false], '₹709 left of ₹9,500');
  assert.deepEqual(short(9500, 9800), [true, false, false]);
  assert.deepEqual(short(9500, 7600), [false, false, false], 'a fifth of it is left');
  assert.ok(!isShort(months[0]), 'the month as a whole has no limit');
});

test('a month seen from the middle is shown but never compared', () => {
  const months = monthsOf([...daily('2026-10', 18, 13, 100), ...daily('2026-11', 1, 30, 100), paid('2026-12-02', 50)], NOW);
  assert.deepEqual(months.map((m) => [m.spent, m.from, m.whole]), [[50, 2, false], [3000, 1, true], [1300, 18, false]]);
  assert.equal(thanBefore(months, 1), undefined);
});

test('one old payment from a statement doesn’t make its month a whole one', () => {
  assert.equal(monthsOf([paid('2026-11-02', 900), paid('2026-12-02', 50)], NOW)[1].whole, false);
});

test('an empty month in between stays in its place, and a year can turn', () => {
  const months = monthsOf([paid('2025-12-30', 700), paid('2026-02-03', 200)], new Date(2026, 1, 10, 9));
  assert.deepEqual(months.map((m) => [m.at.getFullYear(), m.at.getMonth(), m.spent, m.from]), [[2026, 1, 200, 3], [2026, 0, 0, undefined], [2025, 11, 700, 30]]);
});

test('with one month, a plan or something in the future there is nothing to turn to', () => {
  assert.equal(monthsOf([], NOW).length, 1);
  assert.equal(monthsOf([paid('2026-12-02', 50), paid('2027-01-05', 50), paid('2026-11-05', 400, { source: 'plan' })], NOW).length, 1);
});

test('one budget keeps the months and knows which were whole, even when it had nothing in them', () => {
  const food = monthsOf([...daily('2026-10', 1, 31, 100), ...daily('2026-11', 1, 30, 100).map((s) => ({ ...s, categoryId: 'travel', merchant: 'Metro' }))], NOW, (s) => s.categoryId === 'food');
  assert.deepEqual(food.map((m) => [m.spent, m.whole]), [[0, false], [0, true], [3100, true]]);
  assert.equal(thanBefore(food, 1), -3100);
});

test('what stood out in November, each thing once and nothing about a month without payments', () => {
  const l = { spends: [...earlierSpends, ...seedSpends], skips: [...seedSkips, { id: 's', at: '2026-11-20T21:00:00', item: 'Dessert', amount: 240, categoryId: 'food' }], categories: seedCategories };
  const out = stoodOut(l, NOW, 1);
  assert.deepEqual(out.map((x) => x.kind), ['budget', 'place', 'largest', 'skipped', 'invested']);
  const [budget, place, largest, skipped, invested] = out;
  assert.deepEqual(budget, { kind: 'budget', id: 'shopping', by: 2600, spent: 5349 });
  assert.ok(place.kind === 'place' && place.place.name === 'Swiggy' && place.place.count === 6 && place.place.total === 2140);
  assert.ok(largest.kind === 'largest' && largest.spend.merchant === 'Croma');
  assert.ok(skipped.kind === 'skipped' && skipped.amount === 240 && invested.kind === 'invested' && invested.amount === 3000);
  assert.deepEqual(stoodOut({ ...l, spends: seedSpends.filter((s) => s.at > '2026-12'), skips: [] }, NOW, 1), []);
});
