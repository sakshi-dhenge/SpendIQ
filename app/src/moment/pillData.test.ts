import assert from 'node:assert/strict';
import { test } from 'node:test';
import { budgetState } from '../core/money.ts';
import { seedCategories } from '../core/seed.ts';
import { pillFor } from './pillData.ts';

const food = seedCategories.find((c) => c.id === 'food')!;
const on26th = new Date('2026-12-26T21:00:00');

test('the budget at the top of the screen says the same thing short and in full', () => {
  const p = pillFor(food, budgetState(5000, 4160, on26th), { share: 140, spent: 0, left: 140 }, 'en-IN');
  assert.deepEqual([p.short, p.title, p.detail, p.action], ['₹140', 'Food budget: ₹140 for today', '₹840 for 6 days', 'I’m buying']);
});

test('once over, it shows a minus and drops the daily amount', () => {
  const p = pillFor(food, budgetState(5000, 5160, on26th), { share: 0, spent: 0, left: 0 }, 'en-IN');
  assert.deepEqual([p.short, p.title, p.detail, p.fraction], ['−₹160', 'Food budget: ₹160 over', '6 days to go', 0]);
});
