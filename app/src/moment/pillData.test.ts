import assert from 'node:assert/strict';
import { test } from 'node:test';
import { budgetState, dayTotals } from '../core/money.ts';
import { seedCategories, seedSpends } from '../core/seed.ts';
import type { Spend } from '../core/types.ts';
import { pillFor } from './pillData.ts';

const food = seedCategories.find((c) => c.id === 'food')!;
const on26th = new Date('2026-12-26T21:00:00');

test('the budget at the top of the screen says the same thing short and in full', () => {
  const p = pillFor(food, budgetState(5000, 4160, on26th), { share: 140, spent: 0, left: 140 }, 'en-IN', on26th);
  assert.deepEqual([p.text, p.label, p.short, p.title, p.detail, p.action], ['₹840 left for food', 'Food budget, ₹840 left', '₹840', 'Food: ₹840 left this month', 'Till 31 December', 'I’m buying']);
  const last = new Date('2026-12-31T21:00:00');
  assert.equal(pillFor(food, budgetState(5000, 4160, last), { share: 840, spent: 0, left: 840 }, 'en-IN', last).detail, 'Last day of the month');
});

test('once over, it shows a minus and how far over', () => {
  const p = pillFor(food, budgetState(5000, 5160, on26th), { share: 0, spent: 0, left: 0 }, 'en-IN', on26th);
  assert.deepEqual([p.short, p.title, p.detail, p.fraction], ['−₹160', 'Food budget: ₹160 over', '6 days to go', 0]);
});

test('on the day of a plan the bubble shows the money set aside, without a warning', () => {
  const dinner: Spend = { id: 'p', at: '2026-12-31T18:00:00', merchant: 'dinner', amount: 1200, categoryId: 'food', source: 'plan' };
  const pill = (on: string, spends: Spend[]) => {
    const { month, today } = dayTotals(food, spends, new Date(`${on}T20:00:00`));
    return pillFor(food, month, today, 'en-IN');
  };
  const { text, short, detail, tone } = pill('2026-12-31', [...seedSpends, dinner]);
  assert.deepEqual({ text, short, detail, tone }, { text: '₹1,200 set aside', short: '₹1,200', detail: 'You planned this, so enjoy it.', tone: 'ok' });
  // The dinner is more than Food has left, so the days before it still say so.
  assert.equal(pill('2026-12-29', [...seedSpends, dinner]).tone, 'over');
});
