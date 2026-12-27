import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeSpends } from './money.ts';
import { seedCategories } from './seed.ts';
import { asPaid, bigOrder, paidOf, shareSpend } from './share.ts';
import type { Spend } from './types.ts';

const buy = (id: string, amount: number, at: string, x: Partial<Spend> = {}): Spend => ({ id, at, merchant: 'Blinkit', amount, categoryId: 'groceries', source: 'sms', ...x });
const usual = [650, 700, 720, 690].map((n, i) => buy(`u${i}`, n, `2026-12-0${i + 2}T10:00:00`));
const NOW = new Date('2026-12-20T19:00:00');

test('only their part counts, what was paid is kept, and the split can be changed or taken back', () => {
  const s = buy('big', 2500, '2026-12-20T18:50:00');
  const three = shareSpend(s, 3);
  assert.deepEqual([three.amount, three.shared], [833, { paid: 2500, people: 3 }]);
  assert.equal(shareSpend(three, 2).amount, 1250);
  assert.deepEqual(shareSpend(three), s);
  assert.equal(paidOf(three), 2500);
});

test('the bank message for a shared order is still the same payment', () => {
  const mine = shareSpend(buy('typed', 2400, '2026-12-20T18:50:00', { source: 'moment' }), 3);
  const bank = buy('sms', 2400, '2026-12-20T18:51:00');
  const plain = mergeSpends([asPaid(mine)], [bank]);
  assert.equal(plain.added.length, 0);
});

test('an order counts as big from twice the usual, once there are enough orders to know', () => {
  assert.equal(bigOrder([...usual, buy('x', 1300, '2026-12-20T18:50:00')], seedCategories, NOW), undefined);
  const found = bigOrder([...usual, buy('x', 1400, '2026-12-20T18:50:00')], seedCategories, NOW);
  assert.deepEqual([found?.spend.id, found?.usual], ['x', 700]);
  assert.equal(bigOrder([...usual.slice(1), buy('x', 2400, '2026-12-20T18:50:00')], seedCategories, NOW), undefined);
  assert.equal(bigOrder([...usual, buy('x', 2400, '2026-12-18T18:50:00')], seedCategories, NOW), undefined);
});

test('a reference finds its payment every time, however many messages carry it', () => {
  const mine = { ...shareSpend(buy('typed', 2400, '2026-12-20T18:50:00', { source: 'moment' }), 3), ref: '634500000001' };
  const again = ['a', 'b', 'c'].map((id) => buy(id, 2400, '2026-12-20T18:51:00', { ref: '634500000001' }));
  assert.equal(mergeSpends([asPaid(mine)], again).added.length, 0);
  // It also holds when the first of them is matched by shop and amount.
  assert.equal(mergeSpends([buy('row', 2400, '2026-12-20T00:00:00', { source: 'statement' })], again).added.length, 0);
  assert.equal(mergeSpends([asPaid(mine)], [...again, buy('d', 2400, '2026-12-20T19:30:00', { ref: '634500000002' })]).added.length, 1);
});
