import assert from 'node:assert/strict';
import { test } from 'node:test';
import { veto } from '../brain/recap/veto.ts';
import { learn } from '../brain/traits.ts';
import { monthOfSkips, skipAmount } from '../i18n/skips.ts';
import { answer } from './ask.ts';
import { goalState } from './goal.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedNudges, seedSkips, seedSpends } from './seed.ts';
import { nudgesIn, priceOf, rangesFor, skipsIn, sumOf, withoutPaid } from './skips.ts';
import type { Skip, Spend } from './types.ts';

const NOW = new Date(DEMO_NOW);
const pay = (merchant: string, amount: number, at = '2026-12-20T20:00:00', more: Partial<Spend> = {}): Spend => ({ id: `${merchant}${amount}${at}`, at, merchant, amount, categoryId: 'food', source: 'sms', ...more });
const skip = (more: Partial<Skip>): Skip => ({ id: 'k', at: '2026-12-26T20:00:00', item: 'Swiggy', shop: 'Swiggy', amount: 0, categoryId: 'food', goal: 0, ...more });
const ledger = { categories: seedCategories, spends: seedSpends, goal: seedGoal };

test('the ranges come from what this person pays at that shop, in round numbers', () => {
  assert.deepEqual(rangesFor(seedSpends, { shop: 'Swiggy', categoryId: 'food' }, NOW), [{ from: 100, to: 300 }, { from: 300, to: 500 }, { from: 500 }]);
  const dear = [1900, 2400, 3100, 5200, 8000].map((n) => pay('Flipkart', n));
  assert.deepEqual(rangesFor([...seedSpends, ...dear], { shop: 'Flipkart', categoryId: 'shopping' }, NOW).map((r) => r.from), [1500, 2000, 5000]);
});

test('a shop with too few payments borrows from its budget, and an empty month gets plain ranges', () => {
  const few = [pay('Zomato', 9000), ...[90, 110, 130, 180].map((n) => pay('Tea stall', n))];
  assert.ok(rangesFor(few, { shop: 'Zomato', categoryId: 'food' }, NOW)[1].from < 1000);
  assert.deepEqual(rangesFor([], { shop: 'Zomato', categoryId: 'food' }, NOW).map((r) => r.from), [100, 300, 500]);
  for (const n of [1, 20, 90_000]) {
    const [a, b, c] = rangesFor(Array.from({ length: 5 }, (_, i) => pay('Uber', n, `2026-12-1${i}T10:00:00`)), { shop: 'Uber', categoryId: 'food' }, NOW).map((r) => r.from);
    assert.ok(a < b && b < c, `${n}: ${a} ${b} ${c}`);
  }
});

test('an amount is said only as well as it is known', () => {
  const say = (...s: Skip[]) => skipAmount('en-IN', sumOf(s));
  assert.equal(say(skip({ amount: 420 })), '₹420');
  assert.equal(say(skip(priceOf({ from: 300, to: 500 }))), 'about ₹400');
  assert.equal(say(skip(priceOf({ from: 500 }))), '₹500 or more');
  assert.equal(monthOfSkips('en-IN', sumOf([skip({ amount: 420 }), skip(priceOf({ from: 300, to: 500 }))]), 'December'), '2 skips in December, about ₹820 together');
  assert.equal(monthOfSkips('en-IN', sumOf([skip({}), skip({})]), 'December'), '2 skips in December');
});

test('a payment there soon after takes the skip back, and nothing else does', () => {
  const s = [skip({})];
  assert.deepEqual(withoutPaid(s, [pay('SWIGGY LIMITED', 380, '2026-12-26T21:40:00')]), []);
  for (const other of [pay('Swiggy', 380, '2026-12-26T22:30:00'), pay('Swiggy', 380, '2026-12-26T19:30:00'), pay('Zomato', 380, '2026-12-26T20:10:00'), pay('Swiggy', 380, '2026-12-26T20:10:00', { source: 'statement' })]) {
    assert.equal(withoutPaid(s, [other]), s);
  }
});

test('each nudge ends once: in a skip, in an order, or in neither', () => {
  assert.deepEqual(nudgesIn({ nudges: seedNudges, skips: seedSkips, spends: seedSpends }, NOW), { shown: 11, skipped: 5, ordered: 4 });
  // Two nudges and one skip: the skip belongs to the later one.
  const at = (t: string) => ({ pkg: 'in.swiggy.android', at: Date.parse(`2026-12-26T${t}:00`) });
  assert.deepEqual(nudgesIn({ nudges: [at('19:00'), at('19:59')], skips: [skip({})], spends: [] }, NOW), { shown: 2, skipped: 1, ordered: 0 });
  assert.equal(nudgesIn({ nudges: seedNudges, skips: seedSkips, spends: seedSpends }, new Date(2026, 10, 15)).shown, 0);
});

test('habits, the goal and the recap stay true with a range and with a skip that has no amount', () => {
  const skips = [skip({ id: 'a', ...priceOf({ from: 300, to: 500 }) }), skip({ id: 'b' })];
  const v = veto({ ...ledger, skips } as never, { now: NOW, at: NOW, back: 0 } as never)!;
  assert.deepEqual([v.amount, v.how, v.count], [400, 'least', 2]);
  assert.equal(veto({ ...ledger, skips: skips.slice(1) } as never, { now: NOW, at: NOW, back: 0 } as never), undefined);
  assert.match(learn([...seedSpends], [skip({ id: '1' }), skip({ id: '2' }), skip({ id: '3' })], seedCategories).find((t) => t.id === 'good_at_skipping')!.evidence, /3 of your 3/);
  assert.equal(goalState({ ...ledger, goal: { ...seedGoal, wallet: [] } } as never, NOW).from.skip, 0, 'a skip alone gives the goal nothing');
});

test('"how much did I save by skipping" counts a skip without rupees as a skip', () => {
  const asked = (skips: Skip[]) => answer({ kind: 'saved' } as never, { ...ledger, skips }, NOW);
  const { headline, after } = asked([skip(priceOf({ from: 300, to: 500 }))]);
  assert.deepEqual([headline, after], ['₹400', 'or so not spent this month, by skipping']);
  assert.equal(asked([skip({})]).headline, '1 skip in December');
  assert.equal(skipsIn([skip({ categoryId: '', goal: 500 })], NOW).length, 0, 'money put in the goal by hand is no skip');
});
