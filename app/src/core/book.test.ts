import assert from 'node:assert/strict';
import { test } from 'node:test';
import { bookOf, isSpent, monthOf } from './book.ts';
import { countsAsSpent } from './merchants.ts';
import { seedCategories, seedSpends } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import type { Spend } from './types.ts';
import { splitOf } from './where.ts';

const spends = [...earlierSpends, ...seedSpends];

test('the ledger is read once, and again only when it changes', () => {
  const book = bookOf(spends);
  assert.equal(bookOf(spends), book);
  assert.notEqual(bookOf([...spends]), book);
  assert.deepEqual([...book.months.values()].reduce((n, x) => n + x.length, 0), spends.length);
  for (const [month, rows] of book.months) for (const e of rows) assert.equal(monthOf(new Date(e.s.at)), month);
  for (const e of book.rows) assert.equal(isSpent(e), e.s.source !== 'plan' && e.s.amount > 0 && countsAsSpent(e.s), e.name);
});

test('a budget that is made or removed moves its payments without reading the ledger again', () => {
  const s: Spend = { id: 'a', at: '2026-12-10T21:30:00', merchant: 'Corner Studio', amount: 400, categoryId: 'pets', source: 'manual' };
  const list = [s];
  const groups = (ids: string[]) => splitOf(list, ids.map((id) => ({ ...seedCategories[0], id, name: id })), new Date('2026-12-26T20:00:00')).map((g) => g.id);
  assert.deepEqual([groups(['pets']), groups([])], [['pets'], ['unsorted']]);
  assert.equal(bookOf(list).rows[0].part, 'night');
});
