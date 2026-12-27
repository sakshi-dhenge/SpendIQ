import assert from 'node:assert/strict';
import { test } from 'node:test';
import { spendFromMessage } from './bankMessages.ts';
import { importMessages, READER, type MessageLedger } from './messageImport.ts';
import { knownPayee } from './merchants.ts';
import { mergeSpends } from './money.ts';
import { paidOf } from './share.ts';
import type { Spend } from './types.ts';

// Every message here is invented, in the wording banks publish. No real accounts, people or references.
const AT = new Date('2026-12-12T20:16:00').getTime();
const read = (text: string, from = 'VM-HDFCBK-S', at = AT) => spendFromMessage({ from, text, at });

type Case = [bank: string, text: string, merchant: string, amount: number, categoryId: string, ref?: string];
const PAYMENTS: Case[] = [
  ['HDFC UPI', 'Sent Rs.60.00\nFrom HDFC Bank A/C *1234\nTo SHARMA TEA STALL\nOn 12/12/26\nRef 634512345678\nNot You?\nCall 18000000000/SMS BLOCK UPI to 7300000000', 'Sharma Tea Stall', 60, 'food', '634512345678'],
  ['HDFC UPI, older', 'Rs.420.00 debited from a/c **1234 on 12-12-26 to VPA swiggy.rzp@icici(UPI Ref No 634512345678). Not you? Call on 18000000000 to report', 'Swiggy', 420, 'food', '634512345678'],
  ['HDFC RuPay card on UPI', 'Txn Rs.250.00\nOn HDFC Bank Card 1234\nAt zomato-order@hdfcbank \nby UPI 634512345678\nOn 12-12\nNot You?\nCall 18000000000/SMS BLOCK CC 1234 to 7300000000', 'Zomato', 250, 'food', '634512345678'],
  ['HDFC credit card', 'Spent Rs.1249 On HDFC Bank Card 1234 At AMAZON PAY INDIA On 2026-12-12:14:30:12.Not You? To Block+Reissue Call 18000000000/SMS BLOCK CC 1234 to 7300000000', 'Amazon', 1249, 'shopping'],
  ['HDFC debit card', "Alert: You've spent Rs.2,499.00 via Debit Card xx1234 at MYNTRA DESIGNS on 2026-12-12:14:30:12. Avl bal: Rs.10,000.00", 'Myntra', 2499, 'shopping'],
  ['HDFC ATM', 'Rs.2000 withdrawn from HDFC Bank Card x1234 at +MG ROAD ATM on 2026-12-12:18:20:10 Avl bal Rs.10,500.50 Not you? Call 18000000000', 'ATM cash', 2000, 'other'],
  ['HDFC NetBanking', 'Rs.1,00,000.00 debited from HDFC Bank A/c XX1234 on 12-DEC-26 for NetBanking payment to BESCOM. Ref HDFCN52026121212345. Avl bal INR 2,34,567.89', 'BESCOM', 100000, 'other', 'HDFCN52026121212345'],
  ['HDFC NACH', 'PAYMENT ALERT! INR 1500.00 deducted from HDFC Bank A/C No 1234 towards LIC OF INDIA UMRN: HDFC0000001234567890', 'LIC', 1500, 'other'],
  ['ICICI UPI', 'ICICI Bank Acct XX123 debited for Rs 240.00 on 12-Dec-26; BLINKIT credited. UPI:634512345678. Call 18000000000 for dispute. SMS BLOCK 123 to 9200000000.', 'Blinkit', 240, 'groceries', '634512345678'],
  ['ICICI credit card', 'INR 1,899.00 spent using ICICI Bank Card XX1234 on 12-Dec-26 on FLIPKART. Avl Limit: INR 1,20,000.00. If not you, call 18000000000/SMS BLOCK 1234 to 9200000000.', 'Flipkart', 1899, 'shopping'],
  ['ICICI AutoPay', 'Rs 199.00 debited from ICICI Bank Savings Account XX123 on 12-Dec-26 towards Netflix Entertai for Netflix AutoPay Retrieval Ref No.634512345678', 'Netflix', 199, 'other', '634512345678'],
  ['ICICI NetBanking', 'ICICI Bank Account XX123 is debited with INR 799.00 on 12-Dec-26. Info: BIL*ONL*001234567*Airtel. The Available Balance is INR 5,000.00.', 'Airtel', 799, 'other'],
  ['SBI UPI, no currency', 'Dear UPI user A/C X1234 debited by 60.0 on date 12Dec26 trf to ZEPTO MARKETPLACE Refno 634512345678. If not u? call 1800000000. -SBI', 'Zepto', 60, 'groceries', '634512345678'],
  ['SBI credit card', 'Rs.500.00 spent on your SBI Credit Card ending 1234 at SWIGGY on 12/12/26. Trxn. not done by you? Report at https://example.com', 'Swiggy', 500, 'food'],
  ['SBI debit card', 'Dear Customer, transaction number 123456789012 for Rs450.00 by SBI Debit Card X1234 done at 12345678 DMART on 12Dec26 at 19:23:11. Your updated available balance is Rs9000.00.', 'DMart', 450, 'groceries'],
  ['SBI ATM', 'Dear SBI Customer, Rs.2000 withdrawn at SBI ATM S1BW012345 from A/cX1234 on 12Dec26 Transaction Number 1234. Available Balance Rs.8000', 'ATM cash', 2000, 'other'],
  ['Axis UPI', 'INR 350.00 debited\nA/c no. XX1234\n12-12-26, 20:15:30\nUPI/P2M/634512345678/ZOMATO\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank', 'Zomato', 350, 'food', '634512345678'],
  ['Axis credit card', 'Spent INR 799\nAxis Bank Card no. XX1234\n12-12-26 14:33:21 IST\nMYNTRA\nAvl Limit: INR 80000\nNot you? SMS BLOCK 1234 to 919900000000', 'Myntra', 799, 'shopping'],
  ['Axis credit card, older', 'Spent\nCard no. XX1234\nINR 412\n12-12-26 14:33:21\nUber India\nAvl Lmt INR 80000', 'Uber', 412, 'travel'],
  ['Kotak UPI', 'Sent Rs.150.00 from Kotak Bank AC X1234 to blinkit@hdfcbank on 12-12-26.UPI Ref 634512345678. Not you, https://example.com/Fraud', 'Blinkit', 150, 'groceries', '634512345678'],
  ['Kotak credit card', 'INR 1200 spent on Kotak Credit Card x1234 on 12-DEC-26 at IRCTC. Avl limit INR 45000. Not you? Call 18000000000', 'IRCTC', 1200, 'travel'],
  ['Paytm', 'Paid Rs.60 to Corner Bakery from Paytm Payments Bank a/c 91XX1234 on 12-12-2026. UPI Ref: 634512345678. Bal Rs.900', 'Corner Bakery', 60, 'food', '634512345678'],
  ['Bank of Baroda', 'Rs.60.00 Dr. from A/C XXXXXX1234 and Cr. to juicecorner@ybl. Ref:634512345678. AvlBal:Rs1234.50(2026:12:12 20:15:22). Not you? Call 18000000000-BOB', 'Juicecorner', 60, 'food', '634512345678'],
  ['Punjab National Bank', 'A/c XX1234 debited for Rs 60.00 on 12-12-26 thru UPI:634512345678. Not you? SMS BLOCK to 9200000000', 'Unknown payee', 60, 'other', '634512345678'],
  ['Union Bank', 'A/c *1234 Debited for Rs:50.00 on 12-12-2026 20:15:22 by Mob Bk ref no 634512345678 Avl Bal Rs:900.00. If not you, call 18000000000', 'Unknown payee', 50, 'other', '634512345678'],
  ['Federal Bank', 'Rs 60.00 debited via UPI on 12-12-2026 20:15:22 to VPA gpay-11200000000@okbizaxis.Ref No 634512345678.Small txns? Use UPI Lite!-Federal Bank', 'Unknown payee', 60, 'other', '634512345678'],
  ['Rupee sign', '₹60 debited from your Demo Bank account XX1234 to uberindia@axisbank on 12 Dec 2026. RRN 634512345678', 'Uber', 60, 'travel', '634512345678'],
  ['OneCard', "You've spent Rs. 450.00 at DOMINOS PIZZA on your OneCard ending 1234 on 12 Dec.", 'Domino’s', 450, 'food'],
  ['IMPS', 'INR 5,000.00 debited from HDFC Bank XX1234 on 12-DEC-26. Info: IMPS-634512345678-RAVI-DEMO-rent. Avl bal:INR 20,000.00', 'Ravi', 5000, 'other', '634512345678'],
  ['Old UPI wording', 'Money Transfer:Rs 60.00 from HDFC Bank A/c **1234 on 12-12-26 to SHREE STORES UPI: 634512345678 Not you? Call 18000000000', 'Shree Stores', 60, 'other', '634512345678'],
];

test('payments from the common Indian banks are read', () => {
  for (const [bank, text, merchant, amount, categoryId, ref] of PAYMENTS) {
    const s = read(text);
    assert.deepEqual([s?.merchant, s?.amount, s?.categoryId, s?.ref], [merchant, amount, categoryId, ref], bank);
    assert.equal(s?.source, 'sms');
    assert.equal(s?.at.slice(0, 10), '2026-12-12', bank);
  }
});

test('an unsure payee or budget asks, and a well-known one does not', () => {
  const asks = PAYMENTS.filter(([, text]) => read(text)?.needsReview).map(([bank]) => bank);
  assert.deepEqual(asks, ['HDFC UPI', 'HDFC ATM', 'SBI ATM', 'Paytm', 'Bank of Baroda', 'Punjab National Bank', 'Union Bank', 'Federal Bank', 'IMPS', 'Old UPI wording']);
  const repeats = PAYMENTS.filter(([, text]) => read(text)?.repeats).map(([bank]) => bank);
  assert.deepEqual(repeats, ['HDFC NACH', 'ICICI AutoPay']);
});

test('messages where no money left, or that might be, add nothing', () => {
  const ignored: [string, string][] = [
    ['OTP', '123456 is OTP for txn of Rs.500.00 at AMAZON on HDFC Bank Card 1234. Valid till 20:20. Do not share OTP with anyone.'],
    ['OTP that says debited', 'OTP is 123456 for Rs 500.00 debited from A/c XX1234 at SWIGGY.'],
    ['credit', 'Rs.500.00 credited to HDFC Bank A/c XX1234 on 12-12-26 from VPA friend@ybl (UPI 634512345678)'],
    ['money received', 'Received Rs.500.00 in your Kotak Bank AC X1234 from friend@ybl on 12-12-26.UPI Ref:634512345678.'],
    ['credit that names the sender', 'Your A/c XX1234 is credited with Rs 500.00 transferred from RAVI on 12-Dec-26. UPI:634512345678'],
    ['a friend paid', 'RAVI sent Rs.500 to you from Demo Bank. It has been credited to your account XX1234.'],
    ['salary', 'INR 40,000.00 deposited in HDFC Bank A/c XX1234 on 01-DEC-26 for SALARY. Avl bal INR 52,000.00'],
    ['refund', 'Refund of Rs.420.00 from SWIGGY has been processed to your HDFC Bank Card 1234.'],
    ['refund of a debit', 'Rs 420 debited earlier from A/c XX1234 has been refunded.'],
    ['reversal', 'Rs.420.00 debited from A/c XX1234 on 12-12-26 has been reversed. UPI Ref 634512345678'],
    ['balance', 'Available Bal in HDFC Bank A/c XX1234 as on 12-DEC-26 is INR 10,000.00.'],
    ['payment request', 'RAVI has requested Rs.500.00 from you on UPI. On approving, Rs.500 will be debited from your account.'],
    ['collect request', 'Collect request: pay Rs 500 to Shop from your bank a/c. Debited on approval.'],
    ['failed', 'Your UPI payment of Rs.500.00 to SWIGGY from A/c XX1234 has failed. Any amount debited is returned in 3 days.'],
    ['declined', 'Txn of Rs 500 on HDFC Bank Card 1234 at AMAZON declined due to insufficient balance.'],
    ['to be debited', 'E-Mandate! Rs.199.00 will be deducted on 14/12/26 For Netflix mandate from HDFC Bank A/C 1234.'],
    ['due', 'Your HDFC Bank Credit Card bill of Rs 5,000 is due on 14-12-26. Pay from your bank a/c. Ignore if paid.'],
    ['card payment received', 'Payment of Rs 5,000 received on your ICICI Bank Credit Card XX1234 on 12-DEC-26.'],
    ['mandate set up', 'UPI mandate for Rs.500.00 towards Demo Fund from HDFC Bank a/c 1234 is successfully created.'],
    ['offer', 'Get 10% off up to Rs.500 on Rs.2,000 spent on HDFC Bank Cards at MYNTRA. T&C apply.'],
    ['milestone', 'You have spent Rs 25,000 on your SBI Card. Spend Rs 5,000 more for a gift.'],
    ['EMI offer', 'Rs 12,000 spent on your HDFC Bank Card at CROMA can be converted into EMI.'],
    ['foreign currency', 'USD 12.50 spent using ICICI Bank Card XX1234 on 12-Dec-26 on EXAMPLE. Avl Limit: INR 1,20,000.00.'],
    ['toll from a topped-up tag', 'Rs 85.00 debited from your Demo Bank FASTag wallet at Khed Toll Plaza on 12-12-26.'],
    ['a shop, for a payment the bank reports too', 'Paid Rs.420 for your Swiggy order using UPI. Enjoy your meal!'],
    ['empty', ''],
  ];
  for (const [kind, text] of ignored) assert.equal(read(text), undefined, kind);
});

test('people and adverts are ignored, whatever they say', () => {
  const text = PAYMENTS[0][1];
  for (const from of ['+919900000000', '9900000000', '+91 99000 00000', '57575', '', 'VM-HDFCBK-P']) assert.equal(read(text, from), undefined, from);
  assert.ok(read(text, 'alerts@examplebank.in'));
});

test('a late message keeps the day of the payment, and an impossible day is not used', () => {
  const late = (day: string) => read(`Rs.420.00 debited from a/c **1234 on ${day} to VPA swiggy@icici(UPI Ref No 634512345678)`, 'VM-HDFCBK-S', new Date('2026-12-13T00:20:00').getTime())?.at;
  assert.equal(late('12-12-26'), '2026-12-12T12:00:00');
  assert.equal(late('12-12-26 23:58:10'), '2026-12-12T23:58:00');
  for (const day of ['13-12-26', '14-12-26', '31-02-26', '01-01-26']) assert.equal(late(day), '2026-12-13T00:20:00', day);
});

test('a helpline or account number never becomes the reference', () => {
  assert.equal(read('INR 350.00 debited\nA/c no. XX1234\n12-12-26, 20:15:30\nNot you? SMS BLOCKUPI Cust ID to 919900000000\nAxis Bank')?.ref, undefined);
  assert.equal(read('Rs 60 debited from A/c 501000123456 on 12-12-26 to Shop')?.ref, undefined);
});

test('short names of shops do not match people', () => {
  assert.deepEqual(['OLA CABS', 'Swiggy Instamart', 'swiggyupi', 'Uber India'].map((n) => knownPayee(n)?.categoryId), ['travel', 'groceries', 'food', 'travel']);
  for (const name of ['Nicola Shah', 'R Uberoi', 'Jiony', 'Credence', '']) assert.equal(knownPayee(name), undefined, name);
});

const NOW = new Date('2026-12-26T18:00:00').getTime();
function ledgerWith(start: Partial<MessageLedger & { spends: Spend[] }> = {}) {
  const l: MessageLedger & { spends: Spend[] } = {
    ready: true, demo: false, spends: [], readMessages: true, messagesReadAt: 0, readBy: READER,
    importSpends: (s, readAt, settle = (rows) => rows) => {
      const r = mergeSpends(l.spends, s);
      l.spends = settle(r.ledger);
      if (readAt !== undefined) Object.assign(l, { messagesReadAt: readAt, readBy: READER });
      return { added: r.added.length, duplicates: r.duplicates.length };
    },
    ...start,
  };
  return l;
}
/** A phone's inbox, which also counts how it was asked. */
function inbox(...texts: [text: string, at: number][]) {
  const asked: number[] = [];
  const all = texts.map(([text, at]) => ({ from: 'VM-HDFCBK-S', text, at }));
  return { asked, all, read: async (since: number) => { asked.push(since); return all.filter((m) => m.at > since); } };
}
const swiggy = (ref: string, amount = 420) => `Rs.${amount}.00 debited from a/c **1234 to VPA swiggy@icici(UPI Ref No ${ref})`;
const MIN = 60_000;

test('the first read goes back 90 days, and a second read adds nothing', async () => {
  const l = ledgerWith();
  const phone = inbox([swiggy('634512345678'), NOW - 20 * 86_400_000], ['Spent Rs.900 On HDFC Bank Card 1234 At CROMA', NOW - 2 * MIN]);
  assert.equal(await importMessages(() => l, phone.read, NOW), 2);
  assert.equal(phone.asked[0], NOW - 90 * 86_400_000);
  assert.equal(await importMessages(() => l, phone.read, NOW + MIN), 0);
  assert.ok(phone.asked[1] > NOW - 20 * MIN);
  // Even if the time of the last read is lost.
  l.messagesReadAt = 0;
  assert.equal(await importMessages(() => l, phone.read, NOW + 2 * MIN), 0);
  assert.equal(l.spends.length, 2);
});

test('the sample month, an unfinished setup and a switch that is off are never read', async () => {
  for (const state of [{ demo: true }, { ready: false }, { readMessages: false }]) {
    const l = ledgerWith(state);
    const phone = inbox([swiggy('634512345678'), NOW - MIN]);
    assert.equal(await importMessages(() => l, phone.read, NOW), undefined);
    assert.deepEqual([phone.asked.length, l.spends.length, l.messagesReadAt], [0, 0, 0]);
  }
  const l = ledgerWith();
  const switchedOff = async () => { l.readMessages = false; return inbox([swiggy('634512345678'), NOW - MIN]).all; };
  assert.equal(await importMessages(() => l, switchedOff, NOW), undefined);
  assert.equal(l.spends.length, 0);
});

test('a read that fails is tried again from the same place', async () => {
  const l = ledgerWith({ messagesReadAt: 5 });
  await assert.rejects(importMessages(() => l, async () => { throw new Error('no'); }, NOW));
  assert.equal(l.messagesReadAt, 5);
});

test('one payment counts once across a message and a statement, in either order', async () => {
  const row = (p: Partial<Spend>): Spend => ({ id: 'st', at: '2026-12-26', merchant: 'SWIGGY LIMITED', amount: 420, categoryId: 'food', source: 'statement', ...p });
  const card: [string, number] = ['Spent Rs.420 On HDFC Bank Card 1234 At SWIGGY', NOW - MIN];
  for (const [statement, message] of [[row({ ref: '634512345678', merchant: 'UPI' }), [swiggy('634512345678'), NOW - MIN]], [row({}), card]] as [Spend, [string, number]][]) {
    const first = ledgerWith({ spends: [statement] });
    assert.equal(await importMessages(() => first, inbox(message).read, NOW), 0);
    const then = ledgerWith();
    await importMessages(() => then, inbox(message).read, NOW);
    assert.equal(then.importSpends([statement]).added, 0);
  }
});

test('two messages for one payment count once, and two payments count twice', async () => {
  const l = ledgerWith();
  const card = 'Spent Rs.420 On HDFC Bank Card 1234 At SWIGGY';
  await importMessages(() => l, inbox([card, NOW - 3 * MIN], [card, NOW - 2 * MIN], [swiggy('634512345678', 60), NOW - 2 * MIN], [swiggy('634512345679', 60), NOW - MIN]).read, NOW);
  assert.deepEqual(l.spends.map((s) => s.amount), [420, 60, 60]);
});

test('a purchase they told us about is not added again when the bank reports it', async () => {
  const told: Spend = { id: 'm', at: new Date(NOW - 10 * MIN).toISOString(), merchant: 'Chicken biryani', amount: 420, categoryId: 'food', source: 'moment' };
  const l = ledgerWith({ spends: [told] });
  const phone = inbox([swiggy('634512345678'), NOW - 5 * MIN], [swiggy('634512345679'), NOW - 4 * MIN]);
  assert.equal(await importMessages(() => l, phone.read, NOW), 1);
  assert.deepEqual(l.spends.map((s) => [s.merchant, s.ref]), [['Chicken biryani', '634512345678'], ['Swiggy', '634512345679']]);
  assert.equal(await importMessages(() => l, phone.read, NOW + MIN), 0);
});

test('a payment they told us about is counted once, however often its bank message is read', async () => {
  const told = (id: string, minutesAgo: number): Spend => ({ id, at: new Date(NOW - minutesAgo * MIN).toISOString(), merchant: 'Dinner', amount: 2400, categoryId: 'food', source: 'moment' });
  const l = ledgerWith({ spends: [told('first', 30)] });
  assert.equal(await importMessages(() => l, inbox([swiggy('634500000001', 2400), NOW - 28 * MIN]).read, NOW - 20 * MIN), 0);
  // They then buy something else at the same price, and the first message comes twice more.
  l.spends = [...l.spends, told('second', 12)];
  const twice = inbox([swiggy('634500000001', 2400), NOW - 11 * MIN], [swiggy('634500000001', 2400), NOW - 10 * MIN], [swiggy('634500000002', 2400), NOW - 9 * MIN]);
  assert.equal(await importMessages(() => l, twice.read, NOW), 0);
  assert.deepEqual(l.spends.map((s) => [s.id, s.ref]), [['first', '634500000001'], ['second', '634500000002']]);
});

test('nearby equal amounts alone never turn a pharmacy payment into dinner', async () => {
  const dinner: Spend = { id: 'dinner', at: new Date(NOW - MIN).toISOString(), merchant: 'Dinner', amount: 500, categoryId: 'food', source: 'moment' };
  const l = ledgerWith({ spends: [dinner] });
  const phone = inbox(['Bank a/c debited Rs 500 to Pharmacy UPI Ref 700000100001', NOW]);
  await importMessages(() => l, phone.read, NOW);
  assert.equal(l.spends.length, 2);
  assert.equal(l.spends[0].ref, undefined);
  assert.equal(await importMessages(() => l, phone.read, NOW + MIN), 0);
});

test('different references at the same instant survive import and replay with distinct ids', async () => {
  const l = ledgerWith();
  const phone = inbox([swiggy('700000100001'), NOW], [swiggy('700000100002'), NOW]);
  assert.equal(await importMessages(() => l, phone.read, NOW), 2);
  assert.equal(new Set(l.spends.map((s) => s.id)).size, 2);
  assert.equal(await importMessages(() => l, phone.read, NOW + MIN), 0);
});

test('different inbox rows without references remain separate, and the original id survives an update', async () => {
  const m = { at: NOW, from: 'VM-TESTBK-S', text: 'Spent Rs.420 On HDFC Bank Card 1234 At SWIGGY' };
  const old = spendFromMessage(m)!;
  const l = ledgerWith({ spends: [old] });
  const read = async () => [{ ...m, rowId: 'a' }, { ...m, rowId: 'b' }];
  assert.equal(await importMessages(() => l, read, NOW), 1);
  assert.equal(await importMessages(() => l, read, NOW), 0);
  assert.equal(l.spends[0].id, old.id);
});

test('two named food shops do not match on the category alone', async () => {
  const told: Spend = { id: 'z', at: new Date(NOW - MIN).toISOString(), merchant: 'Zomato', amount: 420, categoryId: 'food', source: 'moment' };
  const l = ledgerWith({ spends: [told] });
  assert.equal(await importMessages(() => l, inbox([swiggy('700000100007'), NOW]).read, NOW), 1);
});

const DAYS = 24 * 60 * MIN;
/** An inbox where each message has its own sender. */
const mail = (...rows: [from: string, text: string, at: number][]) => async () => rows.map(([from, text, at]) => ({ from, text, at }));

test('a refund days later goes back to the budget the money left, once', async () => {
  const l = ledgerWith();
  await importMessages(() => l, mail(['VM-HDFCBK-S', 'Spent Rs.1249 On HDFC Bank Card 1234 At AMAZON PAY INDIA', NOW - 6 * DAYS], ['VM-HDFCBK-S', swiggy('634512345678'), NOW - 5 * DAYS]), NOW - 4 * DAYS);
  // Moved to another budget meanwhile. The money goes back there.
  l.spends = l.spends.map((s) => (s.amount === 1249 ? { ...s, categoryId: 'groceries' } : s));
  const back: [string, string, number] = ['VM-ICICIT-S', 'AMAZON PAY INDIA refund of Rs 249.00 credited to your ICICI Bank Credit Card XX1234 on 26-DEC-26.', NOW - MIN];
  const shop: [string, string, number] = ['VM-AMAZON-S', 'Refund of Rs.249 for your Amazon order has been processed to your card.', NOW - 2 * DAYS];
  assert.equal(await importMessages(() => l, mail(shop, back), NOW), 0);
  assert.equal(await importMessages(() => l, mail(shop, back), NOW), 0);
  assert.deepEqual(l.spends.map((s) => [s.merchant, s.amount, s.categoryId]), [['Amazon', 1000, 'groceries'], ['Swiggy', 420, 'food']]);
  assert.equal(paidOf(l.spends[0]), 1249);
  // A statement still knows it as the same payment.
  const row: Spend = { id: 'st', at: l.spends[0].at.slice(0, 10), merchant: 'AMAZON PAY INDIA', amount: 1249, categoryId: 'shopping', source: 'statement' };
  assert.equal(l.importSpends([row]).added, 0);
});

test('a refund with no payment to go back to changes nothing', async () => {
  const l = ledgerWith();
  await importMessages(() => l, mail(['VM-HDFCBK-S', swiggy('634512345678'), NOW - DAYS], ['VM-ICICIT-S', 'MYNTRA refund of Rs 420.00 credited to your ICICI Bank Credit Card XX1234 on 26-DEC-26.', NOW]), NOW);
  assert.deepEqual(l.spends.map((s) => s.amount), [420]);
});

test('money that failed, or went to another account of theirs, is no payment', async () => {
  const sent = (ref: string) => `Rs.5000.00 debited from a/c **1234 to a/c **5678 (UPI Ref No ${ref})`;
  const l = ledgerWith();
  const phone = mail(
    ['VM-HDFCBK-S', sent('700000100001'), NOW - 9 * MIN], ['VM-ICICIT-S', 'Rs.5000.00 credited to your ICICI Bank A/c XX5678 on 26-12-26 (UPI Ref No 700000100001)', NOW - 9 * MIN],
    ['VM-HDFCBK-S', sent('700000100002'), NOW - 8 * MIN], ['VM-HDFCBK-S', 'Rs.5000.00 debited from A/c XX1234 has been reversed. UPI Ref 700000100002', NOW - 7 * MIN],
    // The bank confirms that a person they paid has it. That is still a payment.
    ['VM-HDFCBK-S', sent('700000100003'), NOW - 6 * MIN], ['VM-HDFCBK-S', 'Your beneficiary ASHA DEMO has received Rs. 5000.00 by IMPS Ref No 700000100003', NOW - 5 * MIN],
  );
  assert.equal(await importMessages(() => l, phone, NOW), 1);
  assert.deepEqual(l.spends.map((s) => s.ref), ['700000100003']);
});

test('the thing bought is named on its payment, and never adds one', async () => {
  const l = ledgerWith();
  const card = (amount: number, at: string) => `Spent Rs.${amount} On HDFC Bank Card 1234 At ${at}`;
  await importMessages(() => l, mail(['VM-HDFCBK-S', card(2499, 'AMAZON PAY INDIA'), NOW - 3 * DAYS], ['VM-HDFCBK-S', card(799, 'AMAZON PAY INDIA'), NOW - 2 * DAYS], ['VM-HDFCBK-S', card(1299, 'MYNTRA'), NOW - 2 * DAYS]), NOW - DAYS);
  const orders = mail(
    ['VM-AMAZON-S', 'Your order for Puma Running Shoes worth Rs.2,499 has been placed.', NOW - 5 * MIN],
    // Either Amazon payment could be this one.
    ['VM-AMAZON-S', 'Out for delivery: Your package with "Steel Bottle" will be delivered today.', NOW - 4 * MIN],
    ['VM-MYNTRA-S', 'Shipped: Your Denim Jacket has been shipped.', NOW - 3 * MIN],
    ['VM-ZOMATO-S', 'Your order of Paneer Biryani for Rs.799 has been placed.', NOW - 2 * MIN],
  );
  assert.equal(await importMessages(() => l, orders, NOW), 0);
  assert.equal(await importMessages(() => l, orders, NOW), 0);
  assert.deepEqual(l.spends.map((s) => [s.amount, s.item]), [[2499, 'Puma Running Shoes'], [799, undefined], [1299, 'Denim Jacket']]);
});

test('an investment that repeats stays, so the day before it leaves can be told', () => {
  const sip = read('PAYMENT ALERT! INR 5000.00 deducted from HDFC Bank A/C No 1234 towards DEMO MUTUAL FUND SIP UMRN: HDFC0000001234567890');
  assert.deepEqual([sip?.amount, sip?.categoryId, sip?.repeats], [5000, 'other', true]);
});
