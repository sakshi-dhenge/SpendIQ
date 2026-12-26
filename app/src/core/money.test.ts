import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from './ask.ts';
import { oneDecimal, rupees, shortRupees } from './format.ts';
import { categoryState, cumulative, goalState, mergeSpends, monthState, paceGap, weigh } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from './seed.ts';
import type { Spend } from './types.ts';

const now = new Date(DEMO_NOW);
const [food, , groceries] = seedCategories;

test('demo month matches every figure in the locked design', () => {
  const m = monthState(seedCategories, seedSpends, now);
  assert.deepEqual([m.spent, m.left, m.perDay, m.daysToGo], [13310, 4190, 698, 6]);
  assert.equal(paceGap(m, now), 803);
  assert.equal(categoryState(food, seedSpends, now).left, 840);
  assert.equal(categoryState(food, seedSpends, now).tone, 'low');
  assert.equal(categoryState(groceries, seedSpends, now).left, 900);
  assert.equal(cumulative(seedSpends, now).at(-1), 13310);
});

test('the biryani decision card: 2.2 hours, 340 left, 68 a day, 2 days closer', () => {
  const v = weigh(500, food, seedSpends, seedProfile, seedGoal, now);
  assert.equal(oneDecimal(v.hours), '2.2');
  assert.deepEqual([v.before.perDay, v.after.left, v.after.perDay, v.daysCloser], [140, 340, 68, 2]);
});

test('going over budget reports the overshoot and never a negative daily amount', () => {
  const v = weigh(1000, food, seedSpends, seedProfile, seedGoal, now);
  assert.deepEqual([v.after.overBy, v.after.perDay], [160, 0]);
});

test('skipping moves the goal by exactly the skipped amount', () => {
  const before = goalState(seedGoal, seedSkips, now);
  const after = goalState(seedGoal, [...seedSkips, { id: 'x', at: DEMO_NOW, item: 'Biryani', amount: 500, categoryId: 'food' }], now);
  assert.deepEqual([before.saved, after.saved, after.left, after.daysLeft], [9250, 9750, 12750, 51]);
  assert.equal(before.daysLeft - after.daysLeft, 2);
});

test('the last day of the month still divides by a real day', () => {
  const last = new Date('2026-12-31T20:00:00');
  const v = weigh(100, food, seedSpends, seedProfile, seedGoal, last);
  assert.deepEqual([v.before.daysToGo, v.before.perDay, v.after.perDay], [1, 840, 740]);
});

const spend = (p: Partial<Spend>): Spend => ({
  id: Math.random().toString(36), at: '2026-12-25T11:30:00', merchant: 'Ratna Stores', amount: 310, categoryId: 'groceries', source: 'sms', ...p,
});

test('one payment seen by SMS and in a statement is counted once', () => {
  const byRef = mergeSpends([spend({ ref: '6360' })], [spend({ ref: '6360', source: 'statement', merchant: 'UPI/RATNA' })]);
  const byShape = mergeSpends([spend({})], [spend({ source: 'statement', merchant: 'RATNA STORES PUNE' })]);
  assert.deepEqual([byRef.ledger.length, byShape.ledger.length], [1, 1]);
});

test('two real purchases of the same amount are both kept', () => {
  assert.equal(mergeSpends([spend({ ref: '1' })], [spend({ ref: '2' })]).ledger.length, 2);
  assert.equal(mergeSpends([spend({})], [spend({ at: '2026-12-26T11:30:00' })]).ledger.length, 2);
  const pair = [spend({ source: 'statement' }), spend({ source: 'statement' })];
  assert.equal(mergeSpends([spend({})], pair).ledger.length, 2);
});

test('money is grouped the Indian way', () => {
  assert.deepEqual([0, 840, 4190, 100000, 12345678, -160].map(rupees), ['₹0', '₹840', '₹4,190', '₹1,00,000', '₹1,23,45,678', '-₹160']);
});

test('answers come from the ledger', () => {
  const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
  assert.equal(answer({ kind: 'category_left', categoryId: 'food' }, l, now).headline, '₹840');
  assert.match(answer({ kind: 'top_category' }, l, now).text, /Food is 39%.*₹4,100/);
  assert.equal(answer({ kind: 'goal' }, l, now).headline, '₹13,250');
});

test('the amount beside the camera is short and never more than what is left', () => {
  assert.deepEqual([0, 840, 9999, 10000, 12590, 99999, 125900].map(shortRupees), ['₹0', '₹840', '₹9,999', '₹10k', '₹12.5k', '₹99.9k', '₹1.2L']);
});
