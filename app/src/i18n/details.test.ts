import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Payment } from '../core/money.ts';
import { shownName } from '../core/payeeName.ts';
import { seedCategories, seedSpends } from '../core/seed.ts';
import type { Lang, Spend } from '../core/types.ts';
import { againLine, detailRows, rowFacts, titleOf } from './details.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const pay = (extra: Partial<Payment> = {}): Payment => ({ id: 'sms-1', at: '2026-12-12T20:15:00', merchant: 'DMart', amount: 450, categoryId: 'groceries', source: 'sms', account: 'HDFC', ...extra });
const groceries = seedCategories.find((c) => c.id === 'groceries')!;
const line = (s: Spend, more = {}) => rowFacts(s, 'en-IN', { category: groceries, ...more }).map((x) => x.text);

test('a payment to nobody is called by how it was paid, never "Unknown payee" while anything is known', () => {
  const nobody = (extra: Partial<Payment>) => titleOf(pay({ merchant: 'Unknown payee', ...extra }), 'en-IN');
  assert.deepEqual([nobody({ how: 'upi' }), nobody({ account: 'HDFC 34' }), nobody({ how: 'cash', merchant: 'ATM cash' }), nobody({})], ['UPI payment', 'Card payment', 'Cash from an ATM', 'Bank payment']);
  assert.equal(titleOf(pay({ merchant: 'This purchase', account: undefined, source: 'voice' }), 'en-IN', groceries), 'Groceries');
  for (const lang of LANGS.slice(1)) for (const how of ['upi', 'debit', 'cash', 'netbanking', 'autopay'] as const) {
    assert.match(titleOf(pay({ merchant: how === 'cash' ? 'ATM cash' : 'Unknown payee', how }), lang), /[\u0900-\u097f]/, `${how} in ${lang}`);
  }
});

test('names banks cut or shout are put right only where it is certain', () => {
  for (const [from, to] of [['Bmrcl', 'BMRCL'], ['Fund Idfc Fi', 'Fund IDFC First'], ['Sharma Tea Stall', 'Sharma Tea Stall'], ['Ravi Kumar', 'Ravi Kumar']]) assert.equal(shownName(from), to);
});

test('a row says the most useful first, and never what its picture, title or page says', () => {
  assert.deepEqual(line(pay({ item: 'Rice', how: 'upi' })), ['Rice', '8:15 pm']);
  assert.deepEqual(line(pay({ item: 'Rice', account: 'ICICI 34' })), ['Rice', 'ICICI card', '8:15 pm']);
  assert.deepEqual(line(pay({ item: 'Rice', account: 'ICICI 34' }), { inAccount: true }), ['Rice', '8:15 pm']);
  assert.deepEqual(line(pay({ how: 'upi' })), ['UPI', '8:15 pm']);
  assert.deepEqual(line(pay({ merchant: 'Unknown payee', how: 'upi' })), ['HDFC', '8:15 pm'], 'the way is its title');
  // A message that only says the day has no time to show.
  assert.deepEqual(line(pay({ how: 'upi', at: '2026-12-12T12:00:00' })), ['UPI']);
});

test('the page lists only what is known, and says nothing twice', () => {
  const rows = (s: Payment) => Object.fromEntries(detailRows(s, 'en-IN', groceries).map((r) => [r.key, r.value]));
  assert.deepEqual(rows(pay({ how: 'upi', via: 'Razorpay', item: 'Rice', orderId: 'OD-77', where: 'Pune', written: 'Avenue Supermarts Limited', ref: '634512345678', matchedIds: ['sms:mail-1'] })), {
    with: 'HDFC account', how: 'UPI, through Razorpay', bought: 'Rice', order: 'OD-77', where: 'Pune', called: 'Avenue Supermarts', told: 'HDFC’s text and email', ref: '634512345678',
  });
  assert.deepEqual(rows(pay({ account: 'ICICI 34', how: 'credit' })), { with: 'ICICI credit card ••34', told: 'ICICI’s text' });
  assert.deepEqual(rows(pay({ id: 'x', source: 'voice', account: undefined })), { told: 'You' });
  assert.deepEqual(rows(pay({ source: 'plan' })), {});
});

test('the line about earlier payments reads right in every language', () => {
  assert.equal(againLine(pay(), { nth: 4, of: 4, total: 1240 }, 'en-IN'), '4th time here in December, ₹1,240 together');
  assert.equal(againLine(pay(), { nth: 2, of: 4, total: 1240 }, 'en-IN'), '2nd of 4 times here in December, ₹1,240 together');
  assert.equal(againLine(pay(), { nth: 1, of: 1, total: 450 }, 'en-IN'), undefined);
  for (const lang of LANGS.slice(1)) assert.doesNotMatch(againLine(pay(), { nth: 2, of: 4, total: 1240 }, lang)!, /[a-z]/i);
});

test('every payment of the sample has a line and a list in every language', () => {
  for (const lang of LANGS) for (const s of seedSpends) {
    const category = seedCategories.find((c) => c.id === s.categoryId);
    assert.ok(rowFacts(s, lang, { category }).length, `${s.merchant} in ${lang}`);
    assert.ok(detailRows(s, lang, category).length, `${s.merchant} in ${lang}`);
    if (lang !== 'en-IN') for (const r of detailRows(s, lang, category)) assert.match(r.label, /[\u0900-\u097f]/);
  }
});
