import assert from 'node:assert/strict';
import { test } from 'node:test';
import { examples, line } from './examples.ts';
import { readStatement, type Word } from './read.ts';
import { preview, restore, statementPdf } from './share.ts';

const prepare = (pages: Word[][]) => preview(pages, pages.map(() => [640, 320]))!;
const purchase = (day: number, debit: number) => ({
  at: '2026-12-0' + day, merchant: 'person_1', amount: Math.round(debit / 100), check: { debit, balance: null, dated: true },
});
const purchases = [purchase(1, 42025), purchase(4, 10025), purchase(5, 85050)];

test('card purchases with no running balance need a second reading. Payments, refunds and points stay out', () => {
  const local = readStatement(examples.Cards);
  assert.deepEqual([local.proved.length, local.pending.length], [0, 3]);
  const page = prepare(examples.Cards);
  const result = restore(page, purchases);
  assert.deepEqual([result.partial, result.unchecked, result.pending], [false, [], []]);
  assert.deepEqual(result.proved.map(s => [s.at, s.card, s.account, s.amount]), [
    ['2026-12-01', true, 'HDFC 82', 420], ['2026-12-04', true, 'HDFC 82', 100], ['2026-12-05', true, 'HDFC 54', 851],
  ]);
  for (const text of [statementPdf(page.file), page.sheets.flatMap(s => s.marks.map(m => m.text)).join(' ')]) {
    assert.doesNotMatch(text, /4381|2382|9754|4723|7532|4862|85,000|80,180|4,820|9\.99|points|limit|XXXX|USD/i);
  }
});

test('without a printed purchase total match the day and paise once and restore the payee locally', () => {
  const page = prepare(examples.Card);
  const [first] = purchases;
  const r = restore(page, [first]);
  assert.deepEqual(r.proved.map(s => [s.merchant, s.account, s.card]), [['Fatima Demowala', 'ICICI 49', true]]);
  assert.equal(r.pending.length, 0);
  for (const changed of [{ at: '2026-12-02' }, { amount: 421 }, { check: { ...first.check, balance: 0 } },
    { check: { ...first.check, dated: false } }, { check: { ...first.check, debit: 42024 } }]) {
    const wrong = restore(page, [{ ...first, ...changed }]);
    assert.deepEqual([wrong.proved.length, wrong.pending.length, wrong.partial], [0, 1, true]);
  }
  const equal = [...examples.Card[0], ...line(145, [20, '1 Dec'], [120, 'Swiggy'], [520, '420.25'])];
  assert.equal(restore(prepare([equal]), [first]).pending.length, 2);
  assert.equal(restore(prepare([equal]), [first, first]).proved.length, 2);
});

test('a printed purchase sum off by one paisa holds the whole card statement for review', () => {
  const pages = examples.Cards.map(p => p.map(w => w.text === '1,371.00' ? { ...w, text: '1,371.01' } : w));
  const r = restore(prepare(pages), purchases);
  assert.deepEqual([r.proved.length, r.pending.length, r.unchecked.length], [0, 3, 3]);
  const partial = restore(prepare(examples.Cards), purchases.slice(1));
  assert.deepEqual([partial.pending.length, partial.proved.length, partial.partial], [1, 2, true]);
});

test('an absent balance on a bank row cannot pass as a card. Card summaries and account digits stay covered', () => {
  const bank = examples.IDFC[0].filter(w => w.x < 530 && w.y <= 90);
  assert.equal(restore(prepare([bank]), [purchase(6, 16000)]).proved.length, 0);
  const rows = [...examples.Card[0], ...line(150, [120, 'Available reward points'], [520, '8333']),
    ...line(170, [120, 'Customer ID'], [520, '18434']), ...line(190, [120, 'Credit Limit'], [520, '13,672.00'])];
  const page = prepare([rows]);
  assert.doesNotMatch(statementPdf(page.file), /8333|18434|13,672|3749/);
  assert.equal(page.rows.size, 1);
});

test('the last four digits can follow a short mask, and changing cards does not carry the previous date', () => {
  const pages = [[...examples.Card[0], ...line(150, [20, 'Supplementary Card XX8392']),
    ...line(170, [120, 'SWIGGY'], [520, '130.00']), ...line(195, [20, '4 Dec'], [120, 'SWIGGY'], [520, '100.25'])]];
  const r = restore(prepare(pages), [purchases[0], purchase(3, 13000), purchases[1]]);
  assert.deepEqual(r.proved.map(s => s.account), ['ICICI 49', 'ICICI 92']);
  assert.ok(r.partial);
});

test('a card summary above the table stays covered and a split purchase total is checked', () => {
  const page = [...examples.Card[0], ...line(67, [20, 'Opening Balance'], [520, '3,724.34']),
    ...line(160, [20, 'Total Purchases']), ...line(175, [520, '420.25'])];
  const copy = prepare([page]);
  assert.doesNotMatch(statementPdf(copy.file), /3,724/);
  assert.equal(restore(copy, [purchases[0]]).proved.length, 1);
  const bad = page.map(w => w.y === 175 ? { ...w, text: '421.25' } : w);
  assert.equal(restore(prepare([bad]), [purchases[0]]).proved.length, 0);
});
