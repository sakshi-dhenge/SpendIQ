import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Tell } from './about.ts';
import { categoryState, goalsOf, hasGoal } from './money.ts';
import { goalState } from './goal.ts';
import { moneyNow } from './moneyNow.ts';
import { DEMO_NOW } from './seed.ts';
import { yourMonth } from './yours.ts';

const now = new Date(DEMO_NOW);
const goal = (name: string, amount: number, by: string): Tell => ({ key: 'goal', value: { name, amount, by } });
const pay = (value: number): Tell => ({ key: 'pay', value });
const bill = (subject: string, amount: number): Tell => ({ key: 'bill', subject, value: { amount } });
const CASES: Record<string, Tell[]> = {
  nothing: [],
  'first job': [pay(35_000), bill('rent', 9_000), goal('Phone', 30_000, '2027-06-30')],
  'a small stipend': [pay(6_000), goal('Shoes', 2_500, '2027-02-28')],
  'one rupee': [pay(1), bill('rent', 1)],
  'a high salary': [pay(350_000), { key: 'payday', value: 'last' }, bill('rent', 60_000), bill('emi', 45_000), goal('Trip to Japan', 400_000, '2027-10-31')],
  'bills above the pay': [pay(20_000), bill('rent', 18_000), bill('emi', 9_000)],
  'pay on the 28th': [pay(55_000), { key: 'payday', value: 28 }, bill('family', 10_000)],
  'only rent': [bill('rent', 40_000)],
  emergencies: [pay(50_000), goal('Money for emergencies', 100_000, '2027-12-31')],
  'an emergency fund that is nearly there': [pay(90_000), goal('Money for emergencies', 20_000, '2027-03-31')],
  'no investments': [pay(50_000), bill('sip', 0), bill('insurance', 0), goal('Phone', 30_000, '2027-06-30')],
  'a goal above everything': [pay(30_000), goal('House', 50_00_000, '2027-03-31')],
};

for (const [name, told] of Object.entries(CASES)) test(`a month around ${name} adds up`, () => {
  const m = yourMonth(told);
  const payday = told.find((t) => t.key === 'payday')?.value as number | 'last' | undefined;
  const { accounts, free, promised } = moneyNow({ ...m, ...(payday && { payday }) }, now);
  const said = (key: string) => told.find((t) => t.key === key)?.value;
  if (said('pay')) assert.equal(m.profile.monthlyPay, said('pay'));
  const wish = said('goal') as { name: string; amount: number } | undefined;
  if (wish) assert.deepEqual([m.goal.name, m.goal.target], [wish.name, wish.amount]);
  assert.equal(goalsOf(m).length > 0 && goalsOf(m).every(hasGoal), !!wish);
  if (wish) assert.ok(goalState({ ...m, skips: m.skips, ...(payday && { payday }) }, now).left > 0, 'the goal is already reached');
  // The bank covers all that has a job, and the virtual wallet is whole and not yet the goal.
  assert.ok(accounts.inBank! > 0 && free!.free >= 0, `${accounts.inBank} ${free!.free}`);
  assert.equal(free!.goal, promised);
  assert.ok(wish ? promised > 0 && promised < m.goal.target : !promised, `${promised} of ${m.goal.target}`);
  assert.ok([accounts.inBank!, accounts.onCards, ...m.spends.map((s) => s.amount), ...m.skips.map((s) => s.amount), ...m.told.map((t) => t.amount)].every((n) => Number.isInteger(n) && n >= 0));
  // The same budget is nearly used in every month, so the shop's alert has something to say.
  const food = categoryState(m.categories.find((c) => c.id === 'food')!, m.spends, now);
  assert.ok(food.left > 0 && food.left < food.spent, `${food.left}`);
  assert.equal(new Set(m.spends.map((s) => s.id)).size, m.spends.length);
  assert.equal(m.spends.some((s) => s.merchant === 'Bajaj Finance'), told.some((t) => t.key === 'bill' && t.subject === 'emi'));
});

test('only their own answers are taken for theirs', () => {
  const { book } = yourMonth(CASES['a small stipend']);
  assert.ok(!book.facts.some((f) => f.key === 'bill' || f.key === 'goalWhy') && book.removed.includes('bill:rent'));
});

test('what they said no to is not in their month, and their rent is', () => {
  const none = yourMonth(CASES['no investments']);
  assert.ok(!none.spends.some((s) => ['HDFC Mutual Fund', 'HDFC Life'].includes(s.merchant)));
  const m = yourMonth(CASES['first job']);
  assert.equal(m.profile.rent, 9_000);
  assert.equal(m.spends.filter((s) => s.merchant === 'House rent' && s.amount === 9_000).length, 3);
});
