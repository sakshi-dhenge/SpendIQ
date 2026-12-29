import assert from 'node:assert/strict';
import { test } from 'node:test';
import { budgetState, dayTotals } from '../core/money.ts';
import { seedCategories, seedSpends } from '../core/seed.ts';
import type { Spend } from '../core/types.ts';
import { partAt, pillFor } from './pillData.ts';

const food = seedCategories.find((c) => c.id === 'food')!;
const on26th = new Date('2026-12-26T21:00:00');

const calm = { share: 140, spent: 0, left: 140 };

test('the alert says what is spent, in short and in full, and under it what is left of how much', () => {
  const p = pillFor(food, budgetState(5000, 4160, on26th), calm);
  assert.deepEqual([p.short, p.text, p.title, p.detail, p.action], ['₹4,160', '₹4,160 spent on food', 'Food: ₹4,160 spent this month', '₹840 left of your ₹5,000 budget', 'I’m buying']);
  assert.equal(p.label, 'Food budget, ₹4,160 spent. ₹840 left of your ₹5,000 budget');
});

test('its colour goes from green to amber to red, and once over it names the difference without a minus', () => {
  const at = (spent: number) => pillFor(food, budgetState(5000, spent, on26th), calm);
  assert.deepEqual([1000, 4160, 5160].map((n) => at(n).tone), ['ok', 'low', 'over']);
  const p = at(5160);
  assert.deepEqual([p.short, p.title, p.detail, p.fraction], ['₹5,160', 'Food: ₹5,160 spent this month', '₹160 over your ₹5,000 budget', 1]);
  assert.deepEqual([p.paying, at(4160).paying], ['₹5,160 spent on food, ₹160 over', '₹4,160 spent on food, ₹840 left']);
  const none = pillFor(food, budgetState(0, 300, on26th), calm);
  assert.deepEqual([none.short, none.detail, none.tone], ['₹300', 'No budget set for this', 'ok']);
});

test('the open app gets its own part of the month, by whole name and in its own budget', () => {
  const paid = (merchant: string, amount: number, more: Partial<Spend> = {}): Spend => ({ id: merchant + amount, at: '2026-12-10T13:00:00', merchant, amount, categoryId: 'food', source: 'sms', ...more });
  const spends = [paid('Swiggy', 300), paid('SWIGGY Instamart', 40), paid('Zomato', 500), paid('Swiggy', 900, { categoryId: 'groceries' }), paid('Swiggy', 70, { at: '2026-11-30T13:00:00' }), paid('Swiggy', 60, { source: 'plan' })];
  assert.equal(partAt({ name: 'Swiggy', categoryId: 'food' }, spends, on26th), '₹340 on Swiggy, 2 orders');
  assert.equal(partAt({ name: 'Ola', categoryId: 'travel' }, [paid('Motorola', 900, { categoryId: 'travel' })], on26th), undefined);
});

test('money set aside for a plan is never called spent', () => {
  const dinner: Spend = { id: 'p', at: '2026-12-31T18:00:00', merchant: 'dinner', amount: 1200, categoryId: 'food', source: 'plan' };
  const pill = (on: string, spends: Spend[]) => {
    const { month, today } = dayTotals(food, spends, new Date(`${on}T20:00:00`));
    return pillFor(food, month, today);
  };
  const { short, title, detail, tone } = pill('2026-12-31', [...seedSpends, dinner]);
  assert.deepEqual({ short, title, detail, tone }, { short: '₹5,160', title: 'Food: ₹5,160 spent, ₹1,200 planned', detail: 'You planned this, so enjoy it.', tone: 'ok' });
  // The dinner is more than Food has left, so the days before it still say so.
  const before = pill('2026-12-29', [...seedSpends, dinner]);
  assert.deepEqual([before.short, before.detail, before.tone], ['₹5,160', '₹360 over your ₹6,000 budget', 'over']);
});
