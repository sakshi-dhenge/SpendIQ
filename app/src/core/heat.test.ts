import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bubbleOf, costlyDay, heatOf, usualDay } from './heat.ts';
import type { Spend } from './types.ts';

const NOW = new Date('2026-12-27T17:00:00');
const paid = (amount: number, day: string, source: Spend['source'] = 'sms') => ({ id: `${day}-${amount}`, amount, merchant: 'Shop', categoryId: 'food', at: `${day}T10:00:00`, source }) as Spend;

test('a day is coloured against the person’s usual day, and one rent payment doesn’t wash out the rest', () => {
  const month = [paid(200, '2026-12-20'), paid(300, '2026-12-21'), paid(200, '2026-12-21'), paid(1100, '2026-12-22'), paid(500, '2026-12-23'), paid(14000, '2026-12-05')];
  const usual = usualDay(month, NOW);
  assert.equal(usual, 500);
  assert.deepEqual([0, 150, 300, 500, 800, 14000].map((n) => heatOf(n, usual)), [0, 1, 2, 3, 4, 5]);
  const wide = [0, 20, 150, 500, 850, 14000].map((n) => bubbleOf(n, usual));
  assert.deepEqual([wide[0], wide[4], wide[5]], [0, 1, 1]);
  assert.ok(wide[1] >= 0.6 && wide[1] < wide[2] && wide[2] < wide[3] && wide[3] < 1);
});

test('the first of the month goes by the weeks before it, and money only set aside is not a day’s cost', () => {
  const first = new Date('2026-12-01T09:00:00');
  const before = [paid(400, '2026-11-20'), paid(400, '2026-11-25'), paid(400, '2026-11-28')];
  assert.equal(usualDay([...before, paid(5000, '2026-12-01', 'plan')], first), 400);
  assert.equal(usualDay([], first), 0);
  assert.equal(heatOf(300, 0), 1);
});

test('a weekday is named only when it has come three times and clearly costs more', () => {
  const days = Array.from({ length: 26 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`);
  const saturday = (d: string) => new Date(`${d}T10:00:00`).getDay() === 6;
  assert.deepEqual(costlyDay(days.map((d) => paid(saturday(d) ? 1200 : 400, d)), NOW), { day: 6, each: 1200 });
  // The rent of a Thursday makes that the costliest one, so Saturday can't be called it.
  assert.equal(costlyDay([...days.map((d) => paid(saturday(d) ? 1200 : 400, d)), paid(9000, '2026-12-03')], NOW), undefined);
  assert.equal(costlyDay(days.map((d) => paid(saturday(d) ? 500 : 400, d)), NOW), undefined);
  assert.equal(costlyDay([paid(9000, '2026-12-05')], new Date('2026-12-08T10:00:00')), undefined);
});
