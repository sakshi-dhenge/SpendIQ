import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Spend } from './types.ts';
import { whereItWent } from './where.ts';

const now = new Date('2026-12-24T15:00:00');
const pay = (merchant: string, amount: number, at: string, extra: Partial<Spend> = {}): Spend =>
  ({ id: merchant, at, merchant, amount, categoryId: 'other', source: 'sms', ...extra });

test('this month groups aliases, keeps Instamart separate, and orders both levels by our share', () => {
  const spends = [
    pay('swiggy@bank', 120, '2026-12-05', { shared: { paid: 600, people: 5 } }),
    pay('Bundl Technologies', 50, '2026-12-01'),
    pay('Swiggy Instamart', 185, '2026-12-02'),
    pay('zomato-order@bank', 180, '2026-12-04'),
    pay('NETFLIXUPI', 149, '2026-12-06', { repeats: true }),
    pay('Flipkart', 5000, '2026-12-20', { source: 'plan' }),
    pay('Amazon', 0, '2026-12-07', { refunded: { amount: 440, ids: ['back'] } }),
    pay('Zomato', 900, '2026-11-30'),
    pay('Zomato', 900, '2025-12-23'),
  ];
  assert.deepEqual(whereItWent(spends, now), [
    { kind: 'food_app', total: 350, count: 3, places: [
      { name: 'Zomato', total: 180, count: 1, last: '2026-12-04' },
      { name: 'Swiggy', total: 170, count: 2, last: '2026-12-05' },
    ] },
    { kind: 'quick', total: 185, count: 1, places: [{ name: 'Swiggy Instamart', total: 185, count: 1, last: '2026-12-02' }] },
    { kind: 'subscription', total: 149, count: 1, places: [{ name: 'Netflix', total: 149, count: 1, last: '2026-12-06' }] },
  ]);
  assert.deepEqual(whereItWent(spends, new Date('2027-01-01T12:00:00')), []);
});

test('unidentified payments stay in the total and different shops keep their names', () => {
  const rows = ['Green Kirana', 'GREEN KIRANA', 'Blue Kirana', 'Unknown payee'].map((name) => pay(name, 20, '2026-12-02'));
  const groups = whereItWent(rows, now);
  assert.deepEqual(groups.map((g) => [g.kind, g.total, g.count]), [['grocery', 60, 3], ['local', 20, 1]]);
  assert.deepEqual(groups[0].places.map((p) => p.name), ['Green Kirana', 'Blue Kirana']);
});
