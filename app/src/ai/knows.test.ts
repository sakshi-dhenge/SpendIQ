import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Fact, Tell } from '../core/about.ts';
import { seedCategories, seedGoal } from '../core/seed.ts';
import type { Spend } from '../core/types.ts';
import { knowsFor, paydayNear } from './knows.ts';
import { newNames } from './names.ts';
import { rowsFor } from './outbound.ts';

const NOW = new Date('2026-12-28T10:00:00');
const fact = (t: Tell, more: Partial<Fact> = {}) => ({ ...t, from: 'said', sure: 1, at: '', ...more }) as Fact;
const l = { categories: seedCategories, spends: [] as Spend[] };

test('what they just spoke of comes first, and pay and the reason for the goal never go', () => {
  const facts = [
    fact({ key: 'pay', value: 81234 }), fact({ key: 'goalWhy', value: 'for my sister' }), fact({ key: 'payday', value: 30 }), fact({ key: 'splits', subject: 'groceries', value: 3 }),
    fact({ key: 'worth', subject: 'Netflix', value: 'no' }), fact({ key: 'worth', subject: 'gym', value: 'yes' }), fact({ key: 'bill', subject: 'rent', value: { amount: 12000, day: 3 } }),
    fact({ key: 'habit', subject: 'small_spends', value: {} }, { from: 'noticed', sure: 0.44 }), fact({ key: 'habit', subject: 'weekend_shopper', value: { categoryId: 'shopping' } }, { from: 'noticed', sure: 0.8 }),
  ];
  assert.deepEqual(knowsFor(facts, l, 'kitna bacha?', NOW, newNames()), ['pays rent, ₹12,000 on day 3', 'wants to keep gym', 'could do without Netflix', 'shares groceries with 2', 'gets paid in 2 days', 'seems to shop mostly at weekends']);
  assert.equal(knowsFor(facts, l, 'gym band kar doon?', NOW, newNames())[0], 'wants to keep gym');
  assert.equal(knowsFor(facts, l, 'groceries pe kitna gaya?', NOW, newNames())[0], 'shares groceries with 2');
});

test('payday is told only around the day itself', () => {
  const on = (day: string, payday: number | 'last') => paydayNear(payday, new Date(`2026-12-${day}T23:30:00`));
  assert.deepEqual([on('28', 1), on('31', 1), on('01', 1), on('02', 1), on('15', 1), on('31', 'last'), on('30', 'last')], ['gets paid in 4 days', 'gets paid tomorrow', 'gets paid today', 'was paid yesterday', undefined, 'gets paid today', 'gets paid tomorrow']);
  // 31 January 2027 is a Sunday, so the last working day is the 29th.
  assert.equal(paydayNear('last', new Date('2027-01-28T09:00:00')), 'gets paid tomorrow');
});

test('a place is new the first time money goes there, once we have seen a month without it', () => {
  const pay = (id: string, at: string, merchant: string): Spend => ({ id, at: `2026-${at}T10:00:00`, merchant, amount: 100, categoryId: 'food', source: 'sms', card: true });
  const ledger = { ...l, spends: [pay('a', '11-01', 'Quillonix'), pay('b', '12-05', 'Zoravia'), pay('c', '12-06', 'Zoravia'), pay('d', '12-07', 'Quillonix')], skips: [], goal: seedGoal };
  const { rows, ids } = rowsFor({ period: 'this_month' }, ledger, NOW, newNames());
  assert.deepEqual(rows.filter((r) => r.new).map((r) => ids[r.n]), ['b']);
  assert.equal(rowsFor({ period: 'last_month' }, ledger, NOW, newNames()).rows[0].new, undefined);
});
