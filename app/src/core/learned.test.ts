import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leftOver, lesson, payeeKey, sortedAgain, withLearned } from './learned.ts';
import { placeFor } from './merchants.ts';
import type { Spend } from './types.ts';

const now = new Date('2026-12-24T15:00:00');
const pay = (merchant: string, amount: number, extra: Partial<Spend> = {}): Spend =>
  ({ id: `${merchant}-${amount}`, at: '2026-12-10T12:00:00', merchant, amount, categoryId: 'other', source: 'sms', card: true, needsReview: true, ...extra });

test('only names nothing could place are left over, and never a person', () => {
  const rows = [
    pay('Aarambhvista', 100), pay('AARAMBH VISTA', 250), pay('Zoravia', 200), pay('Newguptastore', 90),
    pay('Swiggy', 900), pay('Green Medicals', 900), pay('Rakesh Gupta', 900), pay('ATM cash', 900), pay('Unknown payee', 900),
    // By UPI this could be a friend.
    pay('Krunesh Vartolia', 900, { ref: '634512345678' }),
    // So could someone paid by bank transfer.
    pay('Krunesh Vartolia', 900, { card: undefined }),
    pay('Birthday thing', 900, { source: 'moment' }), pay('Zoravia', 900, { source: 'plan' }), pay('Zoravia', 900, { repeats: true }),
    pay('Zoravia', 900, { at: '2026-11-10T12:00:00' }), pay('Placed Already', 900, { place: { name: 'Placed', kind: 'store', by: 'ai' } }),
  ];
  assert.deepEqual(leftOver(rows, now), [{ merchant: 'Aarambhvista', total: 350, count: 2 }, { merchant: 'Zoravia', total: 200, count: 1 }, { merchant: 'Newguptastore', total: 90, count: 1 }]);
});

test('AI fills what is open. It never moves a sure brand or a budget the person chose', () => {
  const ai = { name: 'Zoravia Kitchen', kind: 'eating_out', by: 'ai' } as const;
  const book = { zoravia: ai, swiggy: { ...ai, kind: 'store' as const } };
  const [open, chosen, brand] = withLearned([pay('ZORAVIA', 1), pay('Zoravia', 2, { categoryId: 'shopping', needsReview: false }), pay('Swiggy', 3, { categoryId: 'food', needsReview: undefined })], book);
  assert.deepEqual([open.merchant, open.categoryId, open.needsReview, placeFor(open)?.name], ['ZORAVIA', 'food', undefined, 'Zoravia Kitchen']);
  assert.deepEqual([chosen.categoryId, chosen.needsReview], ['shopping', false]);
  assert.deepEqual([brand.categoryId, brand.place], ['food', undefined]);
  const rows = [open, chosen, brand];
  assert.equal(withLearned(rows, book), rows);
  // One payment they sorted alone keeps its budget when the shop is given another.
  const shop = { zoravia: { ...ai, categoryId: 'groceries', by: 'you' as const } };
  assert.deepEqual(withLearned([pay('Zoravia', 1), chosen], shop).map((s) => s.categoryId), ['groceries', 'shopping']);
});

test('the person’s word beats AI and the rules, and keeps the better name', () => {
  const you = lesson('Zoravia', 'groceries', 'groceries', undefined, { name: 'Zoravia Kitchen', kind: 'eating_out', by: 'ai' });
  assert.deepEqual(you, { name: 'Zoravia Kitchen', kind: 'grocery', categoryId: 'groceries', by: 'you' });
  // Swiggy stays Swiggy, in the budget they want.
  assert.deepEqual(lesson('Swiggy', 'groceries', 'groceries'), { name: 'Swiggy', kind: 'food_app', categoryId: 'groceries', by: 'you' });
  const [row] = withLearned([pay('Zoravia', 1, { categoryId: 'food', needsReview: undefined, place: { name: 'Zoravia Kitchen', kind: 'eating_out', by: 'ai' } })], { [payeeKey('Zoravia')]: you });
  assert.deepEqual([row.categoryId, row.needsReview, row.place?.by], ['groceries', false, 'you']);
});

test('old rows get today’s rules, except where the person chose', () => {
  const rows = [pay('Zomatocybs', 1), pay('Zomatocybs', 2, { categoryId: 'groceries', needsReview: false }), pay('Dinner', 3, { source: 'moment', categoryId: 'food' }), pay('Marutitextilesdev', 4)];
  assert.deepEqual(sortedAgain(rows).map((s) => [s.categoryId, s.needsReview]), [['food', undefined], ['groceries', false], ['food', true], ['shopping', true]]);
  const same = sortedAgain(rows);
  assert.equal(sortedAgain(same), same);
});

test('an unplaced name stays private without evidence of a card, even in a statement or screenshot', () => {
  const rows = (['statement', 'upi_lite', 'receipt', 'sms'] as const).map((source) => pay('Aarambhvista', 200, { source, card: undefined }));
  assert.deepEqual(leftOver(rows, now), []);
  assert.deepEqual(leftOver([pay('Aarambhvista', 200, { source: 'statement', card: true })], now), [{ merchant: 'Aarambhvista', total: 200, count: 1 }]);
});
