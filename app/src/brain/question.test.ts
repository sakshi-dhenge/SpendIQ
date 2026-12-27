import assert from 'node:assert/strict';
import { test } from 'node:test';
import { asked, emptyBook, skipped, tell, type Book } from '../core/about.ts';
import { seedCategories } from '../core/seed.ts';
import type { Spend } from '../core/types.ts';
import { askedAt, homeQuestion } from './question.ts';

const at = (s: string) => new Date(`2026-12-${s}:00`);
const buy = (id: string, merchant: string, amount: number, when: string, x: Partial<Spend> = {}): Spend => ({ id, at: `2026-12-${when}:00`, merchant, amount, categoryId: 'groceries', source: 'sms', ...x });
const usual = [650, 700, 720, 690].map((n, i) => buy(`u${i}`, 'Blinkit', n, `0${i + 2}T10:00`));
const shared = [...usual, buy('big', 'Blinkit', 2400, '20T18:50')];
const meal = (when: string, amount: number, x: Partial<Spend> = {}) => buy(`m${when}`, 'Biryani', amount, when, { categoryId: 'food', source: 'moment', ...x });
const ask = (spends: Spend[], when: string, book: Book = emptyBook, urgent = false, last?: string) => homeQuestion({ spends, categories: seedCategories }, book, at(when), { urgent, last });
/** The book after a question was put on Home at this time. */
const after = (q: NonNullable<ReturnType<typeof ask>>, when: string, book: Book = emptyBook) => asked(book, q.id, askedAt(q), at(when));

test('a big order is asked about even when a budget is over, because the answer may fix it', () => {
  const q = ask(shared, '20T19:00', emptyBook, true);
  assert.deepEqual(q, { kind: 'splits', id: 'splits:groceries', spendId: 'big', subject: 'groceries', usual: 700 });
});

test('it is one question a day, and the same order is never raised twice', () => {
  const q = ask(shared, '20T19:00')!;
  const later = [...shared, buy('big2', 'Zepto', 2600, '20T20:00')];
  assert.equal(ask(later, '20T20:10', after(q, '20T19:00')), undefined);
  assert.equal(ask(shared, '21T09:00', after(q, '20T19:00'), false, 'big'), undefined);
});

test('the last answer is offered first next time, and "all mine" ends the question', () => {
  const answered = (n: number) => tell(after(ask(shared, '20T19:00')!, '20T19:00'), [{ key: 'splits', subject: 'groceries', value: n }], 'chose', at('20T19:01'));
  const next = [...shared, buy('big3', 'Blinkit', 2500, '23T18:00')];
  const q = ask(next, '23T19:00', answered(3));
  assert.equal(q?.kind === 'splits' && q.again, 3);
  assert.equal(ask(next, '23T19:00', answered(1)), undefined);
});

test('"Not now" rests the question for a month', () => {
  const book = skipped(after(ask(shared, '20T19:00')!, '20T19:00'), 'splits:groceries');
  assert.equal(ask([...shared, buy('big3', 'Blinkit', 2500, '23T18:00')], '23T19:00', book), undefined);
});

test('"Worth it?" waits for the morning after, and for anything urgent', () => {
  const bought = [meal('20T21:00', 900)];
  assert.equal(ask(bought, '20T22:00'), undefined);
  assert.equal(ask(bought, '21T08:10')?.kind, 'worth');
  assert.equal(ask(bought, '21T14:00'), undefined);
  assert.equal(ask(bought, '21T08:10', emptyBook, true), undefined);
  assert.equal(ask(bought, '22T08:10'), undefined);
  assert.equal(ask([meal('20T21:00', 900, { source: 'sms' })], '21T08:10'), undefined);
});

test('something that was fine that day, or planned, is asked about at most once a week', () => {
  const first = ask([meal('14T13:00', 100)], '15T08:10')!;
  assert.equal(first.kind, 'worth');
  const book = after(first, '15T08:10');
  const other = (x: Partial<Spend>, amount: number) => [{ ...meal('17T13:00', amount, x), merchant: 'Pasta' }];
  assert.equal(ask(other({}, 100), '18T08:10', book), undefined);
  assert.equal(ask(other({ planned: true }, 5000), '18T08:10', book), undefined);
  assert.equal(ask(other({}, 5000), '18T08:10', book)?.kind, 'worth');
});

test('nobody has to defend a bus ticket', () => {
  assert.equal(ask([meal('20T21:00', 900, { categoryId: 'travel' })], '21T08:10'), undefined);
});
