import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asOf, daysOf } from './days.ts';
import type { Upcoming } from './repeats.ts';
import type { Skip, Spend } from './types.ts';

const paid = (at: string, amount: number, more: Partial<Spend> = {}): Spend => ({ id: at + amount, at, merchant: 'Dabba', amount, categoryId: 'food', source: 'sms', ...more });

test('a month is sorted into its days, newest first, and money set aside is not spent', () => {
  const days = daysOf({
    spends: [paid('2026-12-03T09:00:00', 100), paid('2026-12-03T21:00:00', 250), paid('2026-12-31T18:00:00', 1200, { source: 'plan' }), paid('2026-11-03T09:00:00', 999)],
    skips: [{ id: 'k', at: '2026-12-03T20:00:00', item: 'Jacket', amount: 2000, categoryId: 'shopping' } as Skip, { id: 'gift', at: '2026-12-03T20:00:00', item: '', amount: 0, categoryId: '' } as Skip],
    due: [{ key: 'x', merchant: 'X', amount: 299, on: new Date(2026, 11, 27) } as Upcoming],
  }, new Date(2026, 11, 26));
  assert.equal(days.length, 32);
  assert.equal(days[3].paid, 350);
  assert.deepEqual(days[3].rows.map((s) => s.amount), [250, 100]);
  assert.equal(days[3].kept.length, 1);
  assert.deepEqual([days[31].paid, days[31].aside], [0, 1200]);
  assert.equal(days[27].coming, 299);
});

test('an earlier month is read as of its last day', () => {
  const now = new Date(2026, 11, 26, 14);
  assert.equal(asOf(0, now), now);
  assert.deepEqual([asOf(1, now).getMonth(), asOf(1, now).getDate()], [10, 30]);
  assert.deepEqual([asOf(12, now).getFullYear(), asOf(12, now).getMonth()], [2025, 11]);
});
