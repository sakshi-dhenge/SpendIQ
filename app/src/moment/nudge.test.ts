import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ledger } from '../brain/now.ts';
import type { Payment } from '../core/money.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { nudgeFor, paidNudge } from './nudge.ts';

const food = (limit: number): Ledger['categories'] => seedCategories.map((c) => (c.id === 'food' ? { ...c, limit } : c));
const l = (more: Partial<Ledger> = {}): Ledger => ({ categories: food(5000), spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, demo: true, ...more });
const at = (day: number, time = '19:30') => new Date(`2026-12-${day}T${time}:00`);
const nudge = (x: Ledger, now: Date) => nudgeFor(x, x.categories[0], now);

test('the banner never repeats the amount beside the camera, except as they go to pay, when it is gone', () => {
  const n = nudge(l(), at(26))!;
  assert.deepEqual([n.title, n.before, n.days], ['₹160 over your food budget', 'Before you pay: ₹5,160 spent this month', '6 days to go']);
  assert.ok(![n.title, n.detail, n.pause].some((x) => x.includes('5,160')));
  assert.equal(nudge(l({ categories: food(6000) }), at(26))!.title, '₹840 left for food');
  assert.equal(nudge(l({ categories: food(5160) }), at(26))!.title, 'Your food budget is used up');
});

test('its fact is another one each day, fits one line, and never guesses what they have or want', () => {
  const said = [22, 23, 24, 25, 26, 27, 28, 29, 30].map((d) => nudge(l(), at(d))!.detail);
  said.slice(1).forEach((x, i) => assert.notEqual(x, said[i]));
  assert.ok(new Set(said.map((x) => x.replace(/[\d,]+/g, ''))).size >= 4, said.join(' | '));
  for (const x of said) assert.ok(x.length <= 46 && !/\b(?:hungry|need to|want|probably|usually|at home)\b|undefined|NaN/.test(x), x);
});

test('a card bill about to fall due comes before any other fact', () => {
  const due = { kind: 'bill' as const, account: 'HDFC 82', at: '2026-12-10T09:00:00', amount: 12400, due: '2026-12-28' };
  assert.equal(nudge(l({ told: [due] }), at(26))!.detail, 'Card bill of ₹12,400 is due on 28 December');
  assert.equal(nudge(l({ told: [due] }), at(27))!.detail, 'Card bill of ₹12,400 is due tomorrow');
});

test('green says nothing, and neither does money planned for today', () => {
  assert.equal(nudge(l({ categories: food(9000) }), at(26)), undefined);
  assert.equal(nudge(l({ categories: food(0) }), at(26)), undefined);
  const plan: Payment = { id: 'p', at: '2026-12-26T18:00:00', merchant: 'dinner', amount: 1200, categoryId: 'food', source: 'plan' };
  assert.equal(nudge(l({ spends: [...seedSpends, plan] }), at(26)), undefined);
});

test('after paying it says what that did to the month, once, and only when it matters', () => {
  const pay = (merchant: string, amount: number, time = '20:55'): Payment => ({ id: 'new', at: `2026-12-26T${time}:00`, merchant, amount, categoryId: 'food', source: 'sms' });
  const said = (row: Payment, limit: number) => { const x = l({ categories: food(limit) }); return paidNudge({ ...x, spends: [...x.spends, row] }, [row], at(26, '21:00')); };
  const over = said(pay('Swiggy', 489), 5000)!;
  assert.deepEqual([over.title, over.detail, over.tone], ['₹489 paid to Swiggy', 'Food is now ₹649 over, 6 days to go', 'over']);
  assert.equal(said(pay('Swiggy', 489), 6000)!.detail, '₹351 left for food, 6 days to go');
  assert.equal(said(pay('Swiggy', 489), 9000), undefined, 'there is room');
  assert.equal(said(pay('Swiggy', 489, '19:00'), 5000), undefined, 'an old message is no news');
  // A shop they didn't ask it to watch is only worth a word when this payment changed the colour.
  assert.equal(said(pay('Udupi Corner', 60), 5000), undefined);
  assert.equal(said(pay('Udupi Corner', 900), 6000)!.detail, 'Food is now ₹60 over, 6 days to go');
});
