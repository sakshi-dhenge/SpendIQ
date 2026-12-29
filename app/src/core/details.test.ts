import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymentFromMessage, spendFromMessage } from './bankMessages.ts';
import { filled, toldOf, wayOf, type Details } from './details.ts';
import { bankMail } from './mail.ts';
import { combinePayments, mergeSpends, type Payment } from './money.ts';
import { againAt } from './where.ts';
import { seedCategories } from './seed.ts';
import type { Spend } from './types.ts';

// Every message here is invented, in the wording banks publish. No real accounts, people or references.
const AT = new Date('2026-12-12T20:16:00').getTime();
const read = (text: string) => spendFromMessage({ from: 'VM-HDFCBK-S', text, at: AT })!;
const only = (s: Spend): Details => Object.fromEntries((['how', 'via', 'app', 'where', 'written'] as const).flatMap((k) => (s[k] === undefined ? [] : [[k, s[k]]])));

const SAID: [what: string, text: string, details: Details][] = [
  ['UPI said only in the last line', 'Sent Rs.60.00\nFrom HDFC Bank A/C *1234\nTo SHARMA TEA STALL\nOn 12/12/26\nRef 634512345678\nNot You?\nCall 18000000000/SMS BLOCK UPI to 7300000000', { how: 'upi' }],
  ['a service between the shop and the bank', 'Rs.420.00 debited from a/c **1234 on 12-12-26 to VPA swiggy.rzp@icici(UPI Ref No 634512345678). Not you? Call on 18000000000 to report', { how: 'upi', via: 'Razorpay' }],
  ['a company with another name than its shop', 'INR 1,899.00 spent using ICICI Bank Card XX1234 on 12-Dec-26 on AVENUE SUPERMARTS LTD PUNE. Avl Limit: INR 1,20,000.00. If not you, call 18000000000/SMS BLOCK 1234 to 9200000000.', { how: 'credit', where: 'Pune', written: 'Avenue Supermarts Ltd Pune' }],
  ['an app has no branch, only an office', 'Rs.500.00 spent on your SBI Credit Card ending 1234 at SWIGGY BANGALORE on 12/12/26. Trxn. not done by you? Report at https://example.com', { how: 'credit' }],
  ['a debit card', "Alert: You've spent Rs.2,499.00 via Debit Card xx1234 at MYNTRA DESIGNS on 2026-12-12:14:30:12. Avl bal: Rs.10,000.00", { how: 'debit' }],
  ['a cash machine and its place', 'Rs.2000 withdrawn from HDFC Bank Card x1234 at +MG ROAD ATM on 2026-12-12:18:20:10 Avl bal Rs.10,500.50 Not you? Call 18000000000', { how: 'cash', where: 'Mg Road' }],
  ['a cash machine that gives only its number', 'Dear SBI Customer, Rs.2000 withdrawn at SBI ATM S1BW012345 from A/cX1234 on 12Dec26 Transaction Number 1234. Available Balance Rs.8000', { how: 'cash' }],
  ['net banking', 'Rs.1,00,000.00 debited from HDFC Bank A/c XX1234 on 12-DEC-26 for NetBanking payment to BESCOM. Ref HDFCN52026121212345. Avl bal INR 2,34,567.89', { how: 'netbanking' }],
  ['autopay', 'Rs 199.00 debited from ICICI Bank Savings Account XX123 on 12-Dec-26 towards Netflix Entertai for Netflix AutoPay Retrieval Ref No.634512345678', { how: 'autopay' }],
  ['a bank that says no way at all', 'A/c *1234 Debited for Rs:50.00 on 12-12-2026 20:15:22 by Mob Bk ref no 634512345678 Avl Bal Rs:900.00. If not you, call 18000000000', {}],
];
test('a message gives the details it says, and nothing it doesn’t', () => {
  for (const [what, text, details] of SAID) assert.deepEqual(only(read(text)), details, what);
});

test('an email names the app they paid in', () => {
  const body = '<p>You have successfully made a UPI payment of ₹1,000 using the iMobile app to RAVI KUMAR. The amount was debited from your account XX123 through transaction ID 634512345671 on Dec 28, 2026 at 09:44 PM.</p>';
  const mail = bankMail({ id: 'm1', internalDate: String(AT), payload: { mimeType: 'text/html', body: { data: Buffer.from(body).toString('base64url') }, headers: [{ name: 'Authentication-Results', value: 'mx.google.com; dmarc=pass (p=REJECT) header.from=icici.bank.in' }, { name: 'From', value: 'Alerts <alerts@icici.bank.in>' }] } });
  const s = paymentFromMessage(mail!)!.spend;
  assert.deepEqual(only(s), { how: 'upi', app: 'iMobile' });
});

test('no UPI ID, phone number or email is ever kept, and a person leaves only the service', () => {
  for (const to of ['9876543210@ybl', 'fatima.demo@okaxis', 'gpay-11200000000@okbizaxis', '98765 43210@paytm', 'asha.k@example.com']) {
    const s = read(`Rs.60.00 debited from a/c **1234 on 12-12-26 to VPA ${to} FATIMA DEMOWALA (UPI Ref No 634512345678). Not you? Call on 18000000000 to report`);
    const { how, via, ...rest } = only(s);
    assert.equal(how, 'upi');
    assert.ok(via === undefined || ['PhonePe', 'Google Pay', 'Paytm'].includes(via), via);
    assert.deepEqual(rest, {}, to);
  }
});

const pay = (extra: Partial<Payment>): Payment => ({ id: 'sms-1', at: '2026-12-12T20:15:00', merchant: 'DMart', amount: 450, categoryId: 'groceries', source: 'sms', account: 'HDFC', ref: '634512345678', ...extra });
test('a text and an email about one payment keep the best of both', () => {
  const text = pay({ how: 'upi', written: 'Avenue Supermarts Limited' });
  const mail = pay({ id: 'mail-1', via: 'Razorpay', where: 'Pune', orderId: 'OD-77', item: 'Rice' });
  for (const rows of [[text, mail], [mail, text]]) {
    const { ledger } = mergeSpends([], rows);
    assert.equal(ledger.length, 1);
    const [s] = ledger;
    assert.deepEqual({ ...only(s), orderId: s.orderId, item: s.item, merchant: s.merchant }, { how: 'upi', via: 'Razorpay', where: 'Pune', written: 'Avenue Supermarts Limited', orderId: 'OD-77', item: 'Rice', merchant: 'DMart' });
    assert.deepEqual(toldOf(s), ['text', 'mail']);
  }
  assert.ok(!('written' in combinePayments(pay({}), pay({ id: 'mail-2' }))));
});

test('an older saved payment gets its details when the message is read again, and what they corrected stays', () => {
  const old = pay({ merchant: 'Vegetables', categoryId: 'food', needsReview: false, place: { name: 'Vegetables', kind: 'grocery', by: 'you' } });
  const { ledger, added } = mergeSpends([old], [pay({ how: 'debit', where: 'Pune' })]);
  assert.equal(added.length, 0);
  assert.deepEqual(ledger, [{ ...old, how: 'debit', where: 'Pune' }]);
  assert.equal(mergeSpends(ledger, [pay({ how: 'debit', where: 'Pune' })]).ledger, ledger, 'nothing new changes nothing');
  assert.equal(filled(old, old), old);
  // Saved before any of this was read.
  assert.equal(wayOf(pay({ account: 'HDFC 34' })), 'credit');
  assert.equal(wayOf(pay({})), undefined);
});

test('a payment knows which one it is at its place this month, in the order they were made', () => {
  const at = (d: number, extra: Partial<Payment> = {}) => pay({ id: `d${d}`, at: `2026-12-${String(d).padStart(2, '0')}T10:00:00`, ref: undefined, ...extra });
  const rows = [at(20), at(3), at(11), at(9, { merchant: 'Zepto' }), { ...at(2), id: 'nov', at: '2026-11-02T10:00:00' }];
  const again = againAt(rows[2], rows, seedCategories);
  assert.deepEqual([again?.nth, again?.of, again?.total, again?.name], [2, 3, 1350, 'DMart']);
  assert.equal(againAt(at(5, { id: 'x', merchant: 'Unknown payee' }), [at(5, { id: 'x', merchant: 'Unknown payee' })], seedCategories), undefined);
});
