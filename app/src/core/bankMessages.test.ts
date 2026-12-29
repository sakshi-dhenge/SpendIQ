import assert from 'node:assert/strict';
import { test } from 'node:test';
import { paymentFromMessage, refundFromMessage, spendFromMessage } from './bankMessages.ts';
import { FIRST_READ_DAYS, importMail, importMessages, withoutMailRefunds, READER, type MessageLedger } from './messageImport.ts';
import { countsAsSpent, keptApart, knownPayee, placeFor } from './merchants.ts';
import { creditFromMessage } from './moneyIn.ts';
import { mergeSpends } from './money.ts';
import { paidOf } from './share.ts';
import { accountsNow, remember } from './accounts.ts';
import type { Spend, Told } from './types.ts';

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

test('a fee the bank takes is named, and a warning about one changes nothing', () => {
  const who = (text: string) => read(text)?.merchant;
  assert.equal(who('Rs.118.00 debited from HDFC Bank A/c XX4321 on 12-12-26 towards SMS charges. Avl bal Rs.8,200.00'), 'Bank charges, sms charges');
  assert.equal(who('Your A/c XX4321 is debited with INR 590.00 on 12-12-26 for min bal chrgs. Avl Bal INR 4,100.00'), 'Bank charges, min bal chrgs');
  assert.equal(who('Rs.500.00 debited from A/c XX4321 on 12-12-26 for LATE PAYMENT FEE.'), 'Bank charges, late payment fee');
  assert.equal(who('Rs.450.00 debited from A/c XX4321 to SWIGGY on 12-12-26. Pay your card on time to avoid a late fee.'), 'Swiggy');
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
  const l: MessageLedger & { spends: Spend[]; told: Told[] } = {
    ready: true, demo: false, spends: [], readMessages: true, messagesReadAt: 0, readBy: READER,
    importSpends: (s, readAt, settle = (rows) => rows) => {
      const r = mergeSpends(l.spends, s);
      l.spends = settle(r.ledger);
      if (readAt !== undefined) Object.assign(l, { messagesReadAt: readAt, readBy: READER });
      return { added: r.added.length, duplicates: r.duplicates.length };
    },
    told: [], tell: (facts) => { l.told = remember(l.told, facts); },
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

test('the first read goes back six months, and a second read adds nothing', async () => {
  const l = ledgerWith();
  const phone = inbox([swiggy('634512345678'), NOW - 20 * 86_400_000], ['Spent Rs.900 On HDFC Bank Card 1234 At CROMA', NOW - 2 * MIN]);
  assert.equal(await importMessages(() => l, phone.read, NOW), 2);
  assert.equal(phone.asked[0], NOW - FIRST_READ_DAYS * 86_400_000);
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

test('a mandate tells how it was paid. The purpose or beneficiary tells what it was for', () => {
  const cases = {
    invest: ['ACH-DR-INDIAN CLEARING CORP LTD', 'ECS/BSESTARMF', 'NACH DR NSE CLEARING LTD', 'to KFINTECH for SIP', 'to CAMS folio no. A123', 'to ZERODHABROKINGLTD CLIENT ACCOUNT', 'to HDFCMF', 'for PPF contribution', 'towards digital gold', 'towards RD instalment', 'to NPS Trust', 'for SIP instalment'],
    loan: ['towards loan A/c XX123', 'for EMI of home loan', 'to CapFloat Financial Services', 'to Amazon Pay Later repayment', 'to BAJAJ FINANCE LTD', 'by standing instruction towards vehicle loan'],
    insurance: ['towards policy no. XX123', 'towards Star Health Insurance', 'to ABC Insurance Broking', 'for term insurance premium', 'NACH-DR-LIC OF INDIA'],
    bills: ['for society maintenance', 'towards property tax', 'to Example College fees', 'for water bill'],
  };
  const wrong: string[] = [];
  for (const [kind, tails] of Object.entries(cases)) for (const tail of tails) {
    const s = read('INR 5000 debited from Demo Bank a/c XX123 ' + tail);
    if (!s || placeFor(s)?.kind !== kind) wrong.push(tail);
  }
  assert.deepEqual(wrong, []);
});

test('similar names, offers, mandates and receipts are not finance debits', () => {
  for (const name of ['Angel Medicals', 'Bajaj Electronics', 'Max Fashion', 'Sip N Dine', 'Star Health Clinic', 'Fibe Gym', 'Kuvera Sweets', 'Cams Studio', 'Royal Sundaram Hotel', 'NETC FASTag recharge', 'Premium Bakery', 'Gold Palace Jewellers', 'Mutual Friends Cafe', 'Capital Kitchen', 'RD Motors', 'NPS School Fees', 'Growwell Foods', 'CAMS Camera Shop', 'Amazon Pay India', 'YouTube Premium']) {
    const s = read('INR 450 debited from Demo Bank a/c XX123 to ' + name);
    assert.ok(s && !['invest', 'loan', 'insurance'].includes(placeFor(s)?.kind ?? ''), name);
  }
  for (const line of ['A/c XX123 will be debited INR 500 for EMI', 'ECS debit of INR 500 from bank account returned unpaid', 'Mandate for INR 500 successfully registered on your bank account', 'INR 500 blocked for IPO in account', 'Your loan account has been credited with INR 500', 'SIP of INR 500 received in folio, units allotted']) assert.equal(read(line), undefined, line);
});

test('a reader upgrade keeps choices, identifies each row separately and restores missing investments once', async () => {
  const at = NOW - 70 * 86_400_000;
  const row = (rowId: string, text: string) => ({ at, rowId, text, from: 'VM-TESTBK-S' });
  const messages = [row('1', 'INR 500 debited from bank account to Zerodha'), row('2', 'INR 500 debited from bank account towards credit card bill'), row('3', 'INR 500 debited from bank account for EMI'), row('4', 'INR 500 debited from bank account towards insurance premium')];
  const old = (id: string): Spend => ({ id: 'sms-' + at + '-500-row-' + id, merchant: 'Unknown payee', source: 'sms', at: new Date(at).toISOString(), amount: 500, categoryId: 'other' });
  const mine = { ...old('4'), categoryId: 'food', needsReview: false, place: { name: 'My choice', kind: 'eating_out' as const, by: 'you' as const } };
  const l = ledgerWith({ messagesReadAt: NOW - MIN, readBy: 2, spends: [old('2'), old('3'), mine, old('5')] });
  const read = async (since: number) => messages.filter((m) => m.at >= since);
  assert.equal(await importMessages(() => l, read, NOW), 1);
  assert.equal(await importMessages(() => l, read, NOW + MIN), 0);
  assert.deepEqual(l.spends.map((s) => [s.id.slice(-1), placeFor(s)?.kind]), [['3', 'loan'], ['4', 'eating_out'], ['5', undefined], ['1', 'invest']]);
  assert.deepEqual(l.spends[1], mine);
});

test('an empty upgrade read leaves the full 90 day retry available', async () => {
  const l = ledgerWith({ readBy: READER - 1, messagesReadAt: NOW - MIN });
  const before = l.messagesReadAt;
  assert.equal(await importMessages(() => l, async () => [], NOW), 0);
  assert.deepEqual([l.readBy, l.messagesReadAt], [READER - 1, before]);
  const phone = inbox(['INR 700 debited from bank a/c to Groww', NOW - 80 * DAYS]);
  assert.equal(await importMessages(() => l, phone.read, NOW + MIN), 1);
  assert.equal(l.readBy, READER);
});

test('a posted standing instruction can be a debit entry, a card confirmation or an institution receipt', () => {
  for (const [kind, line] of [
    ['loan', 'A debit transaction of Rs.500 in A/c XX5432 vide SI/123456/XYZ LOAN A/C XX12'],
    ['loan', 'We have received EMI of Rs.500 against your loan A/c XX123. Thank you'],
    ['loan', 'Rs 500 collected towards loan repayment via eNACH.'],
    ['insurance', 'A/c XX5432 INR 500 Dr. ECS/11111/EXAMPLE INSURANCE/UMRN ABCDE'],
    ['insurance', 'Your recurring payment of INR 500 on Demo Bank credit card for LIC was processed.'],
    ['insurance', 'Rs.500 debited from account as annual premium of PMJJBY'],
    ['insurance', 'NACH debit of Rs 500 for PM Suraksha Bima Yojana from A/C XX5432.'],
    ['invest', 'Rs.500 debited vide ACH-DR/23456789/AXISMF/549584'],
    ['invest', 'We have received your SIP payment of INR 500 in folio 123.'],
    ['bills', 'Demo Bank A/c 1234 debited by Rs 500 for Little Flower Public School'],
    ['bills', 'ECS/DR/123321/Mango Co-op Housing Society Ltd/Rs.500 debited'],
  ]) {
    const s = read(line);
    assert.deepEqual([s?.amount, s && placeFor(s)?.kind], [500, kind], line);
  }
});

test('a payment still due, a mandate being processed and a loan disbursal are not debits', () => {
  for (const line of [
    'Upcoming: EMI of Rs 500 will be collected from your account.',
    'Debit transaction of Rs.500 due tomorrow on your bank account for EMI.',
    'NACH Mandate: INR 500 for BSE Star MF received today for processing.',
    'A/C XX5432: Your mandate of INR 500 has been registered, next debit on 14/01/27.',
    'Payment of Rs.500 against e-mandate on credit card for LIC could not be processed.',
    'Your PMJJBY premium of Rs 500 is due. Ensure balance for debit in bank account.',
    'Your loan amount of Rs.500 has been credited to your bank account.',
    'You received INR 500 from AXIS MF on redemption of your SIP.',
    'Your SIP request of Rs.500 has been received in folio 123.',
    'Payment of Rs.500 received towards your credit card bill via BBPS.',
  ]) assert.equal(read(line), undefined, line);
});

test('a lender confirmation and a bank debit describe one payment in either order, two debits stay two', async () => {
  const sms = (rowId: string, text: string, minutes: number) => ({ rowId, from: 'VM-TESTBK-S', at: NOW - minutes * MIN, text });
  const debit = sms('1', 'Demo Bank: A/c XX1234 debited by Rs.1500 for Bajaj Finance EMI', 60);
  const receipt = sms('2', 'We have received your EMI of Rs.1500 against your loan account. Bajaj Finance', 5);
  const another = { ...debit, rowId: '3' };
  for (const first of [[debit, receipt], [receipt, debit]]) {
    const l = ledgerWith();
    assert.equal(await importMessages(() => l, async () => first, NOW), 1);
    assert.equal(await importMessages(() => l, async () => [...first, another], NOW + MIN), 1);
    assert.equal(await importMessages(() => l, async () => [...first, another], NOW + MIN), 0);
    assert.deepEqual(l.spends.map((s) => s.amount), [1500, 1500]);
  }
});

test('one UPI mandate number can appear on several debits and is never a transaction reference', async () => {
  const line = 'A/C XX12 debited by Rs.400 to BSE Star MF UPI Mandate ID 700000100001';
  const l = ledgerWith();
  const phone = inbox([line, NOW - 31 * DAYS], [line, NOW - MIN]);
  assert.equal(await importMessages(() => l, phone.read, NOW), 2);
  assert.deepEqual(l.spends.map((s) => s.ref), [undefined, undefined]);
  assert.equal(read(line + ' UPI Ref 600000123456')?.ref, '600000123456');
});

test('redemptions and unrelated credits cannot erase a broker payment', async () => {
  const l = ledgerWith();
  const phone = inbox(
    ['Demo Bank A/c XX123 debited by INR 5000 to Zerodha', NOW - DAYS],
    ['INR 5000 received from Zerodha in your bank account for redemption.', NOW - MIN],
  );
  assert.equal(await importMessages(() => l, phone.read, NOW), 1);
  assert.equal(l.spends[0].amount, 5000);
});

test('a sales pitch after a posted purchase never removes the purchase or turns it into a loan', () => {
  for (const offer of [
    'can be converted into EMI.', 'Convert to EMI with one tap.', 'You are eligible for a personal loan up to Rs.50,000.',
    'Avail easy EMIs. T&C apply.', 'To convert this transaction to EMI, send SMS today.',
  ]) {
    const row = read('Rs 12,000 spent on your Demo Bank Card at CROMA ' + offer);
    assert.deepEqual([row?.amount, row?.merchant, row?.categoryId, row?.purpose], [12000, 'Croma', 'shopping', undefined], offer);
  }
  assert.equal(read('Pre-approved loan up to Rs.10000 with your bank card. Apply now!'), undefined);
});

test('a product word inside a shop name does not make a UPI purchase a loan', () => {
  for (const shop of ['EMI Stationery', 'EMI Hardware', 'EMI Home Appliances', 'EMI Traders', 'EMI Furniture Mart', 'Home Finance Cafe', 'Loan Bazaar Books']) {
    const row = read('Demo Bank A/c XX12 debited Rs 90. UPI/P2M/634512345678/' + shop);
    assert.ok(row && placeFor(row)?.kind !== 'loan', shop);
  }
});

test('the account can follow a processed card payment, or a fund may acknowledge an outward transfer', () => {
  for (const [kind, line] of [
    ['insurance', 'Payment for LIC of INR 850 by registered e-mandate ID XY123 on your Demo Bank card is processed successfully.'],
    ['bills', 'Payment INR 850 for Airtel by SI ID 1234 on your credit card is processed successfully.'],
    ['invest', 'We have received Rs.850 by NEFT from your bank account for Example Mutual Fund.'],
    ['loan', 'INR 850 debited from account for loan repayment due on 12/12/26.'],
  ]) {
    const row = read(line);
    assert.deepEqual([row?.amount, row && placeFor(row)?.kind], [850, kind], line);
  }
  for (const line of [
    'Your E-Mandate for LIC of Rs 850 is registered successfully on credit card.',
    'Your EMI of Rs 850 is due on 12/12/26. Your bank account will be debited.',
    'You received INR 850 by NEFT from Example Mutual Fund in your account.',
    'We have received a request for your LIC payment of INR 850 on your card.',
  ]) assert.equal(read(line), undefined, line);
});

test('slash fields can contain a product or a biller after the reference and a person’s name', () => {
  for (const [kind, text] of [
    ['invest', 'Info: TFR/123451234512/ASHOK SHAH/PPF/XX567'],
    ['invest', 'NACH/ABC12345678909/INDIAN CLEAR*XXXX1234'],
    ['loan', 'NEFT/DEMO345600789321/AXIS FINANCE LIMITED'],
    ['bills', 'BBPS/DEMO00034567890000123/ELECTRICITY/BESCOM/Z4'],
    ['bills', 'BIL/DEMO00034567890000123/MAHAVITARAN/1234'],
    ['bills', 'UPI/P2M/700000123456/ABC COLLEGE OF ARTS/TUITION FEE'],
  ]) {
    const s = read('INR 500 debited from Demo Bank a/c XX123 ' + text);
    assert.equal(s && placeFor(s)?.kind, kind, text);
  }
  for (const name of ['Axis Bank', 'ICICI Bank', 'Indian Cleaners', 'National Security Services', 'ABC College Road Cafe', 'BSE Trading Books']) {
    const s = read('INR 500 debited from Demo Bank a/c XX123 to ' + name);
    assert.ok(s && !['loan', 'invest', 'bills'].includes(placeFor(s)?.kind ?? ''), name);
  }
});

test('changing a mandate ID to its true transaction reference does not duplicate an existing inbox row', async () => {
  const message = { from: 'VM-TESTBK-S', rowId: '91', at: NOW - MIN, text: 'A/C XX12 debited by Rs.400 to BSE Star MF UPI Mandate ID 700000100001. UPI Ref 600000123456' };
  const old = { ...spendFromMessage(message)!, id: 'sms-' + message.at + '-400-row-91-700000100001', ref: '700000100001', purpose: undefined };
  const l = ledgerWith({ messagesReadAt: NOW - MIN, readBy: READER - 1, spends: [old] });
  for (const at of [NOW, NOW + MIN]) assert.equal(await importMessages(() => l, async () => [message], at), 0);
  assert.deepEqual(l.spends.map((s) => [s.id, s.ref, s.purpose]), [[old.id, '600000123456', 'invest']]);
});

test('a late alert with a printed time uses it even on the same day', () => {
  const when = read('Spent INR 240 on Credit Card XX1234 at SHOP on 12-12-2026 16:48:23');
  assert.equal(when?.at, '2026-12-12T16:48:23');
  assert.equal(read('Spent Rs.250 On Bank Card 1234 At SHOP On 2026-12-12:16:48:23')?.at, when?.at);
});

test('two differently priced orders for the same item both keep their name', async () => {
  const l = ledgerWith();
  await importMessages(() => l, mail(...[320, 460].flatMap((n, i): [string, string, number][] => [
    ['VM-HDFCBK-S', `Spent Rs.${n} On HDFC Bank Card 1234 At AMAZON`, NOW - (i + 1) * DAYS],
    ['VM-AMAZON-S', `Your order for Steel Bottle worth Rs.${n} has been placed.`, NOW - (i + 1) * DAYS + MIN],
  ])), NOW);
  assert.deepEqual(l.spends.map((s) => s.item), ['Steel Bottle', 'Steel Bottle']);
});

test('the original purchase date on a refund corrects a guess, even after the text', async () => {
  const purchases = [900, 700].map((n, i) => ({ from: 'VM-ICICIT-S', text: `Spent INR ${n} on Credit Card XX1022 at MYNTRA`, at: NOW - (8 - i * 5) * DAYS }));
  const back = { from: 'VM-ICICIT-S', text: 'Refund of INR 250 from MYNTRA has been credited to your Credit Card XX1022.', at: NOW - MIN };
  const letter = { ...back, from: 'mail:ICICI', at: NOW, text: back.text + ' Original transaction date: 18-12-2026.' };
  for (const order of [[back, letter], [letter, back]]) {
    const l = ledgerWith();
    await importMessages(() => l, async () => purchases, NOW - DAYS);
    for (const m of [...order, ...order]) await importMessages(() => l, async () => [m], NOW);
    assert.deepEqual(l.spends.map((s) => s.amount), [650, 700]);
    assert.equal(l.spends[0].refunded?.ids.length, 1);
  }
});

test('text, email, statement and order give one named payment in all 24 orders', async () => {
  const buy = { rowId: 'a', from: 'VM-HDFCBK-S', text: 'Spent Rs.800 On HDFC Bank Card 9012 At AMAZON', at: NOW - 5 * MIN };
  const email = { rowId: 'b', from: 'mail:HDFC', text: 'INR 800 spent on Credit Card XX9012 at AMAZON INDIA', at: NOW };
  const order = { from: 'VM-AMAZON-S', text: 'Your order for Canvas Bag worth Rs.800 has been placed.', at: NOW };
  const line: Spend = { source: 'statement', id: 'line', amount: 800, merchant: 'Amazon', categoryId: 'shopping', at: '2026-12-26' };
  const permutations = (xs: string[]): string[][] => xs.length ? xs.flatMap((x) => permutations(xs.filter((y) => x !== y)).map((rest) => [x, ...rest])) : [[]];
  for (const sequence of permutations(['text', 'email', 'statement', 'order'])) {
    const l = ledgerWith();
    for (const source of sequence) {
      if (source === 'statement') l.importSpends([line]);
      else if (source === 'email') importMail(l, [email]);
      else await importMessages(() => l, async () => [source === 'order' ? order : buy], NOW);
    }
    assert.deepEqual(l.spends.map((s) => [s.account, s.item, s.amount]), [['HDFC 12', 'Canvas Bag', 800]], sequence.join(', '));
  }
});

test('a text confirms a mailed refund and two separate credits can have the same amount', async () => {
  const l = ledgerWith();
  const message = (ref: string) => ({ at: NOW, from: 'VM-HDFCBK-S', text: `Refund of Rs.40 from AMAZON credited to A/c XX1234 UPI Ref ${ref}` });
  const back = message('700000100001');
  await importMessages(() => l, inbox(['Spent Rs.200 On HDFC Bank Card 1234 At AMAZON', NOW - DAYS]).read, NOW - DAYS);
  importMail(l, [{ ...back, from: 'mail:HDFC' }]);
  await importMessages(() => l, async () => [back, message('700000100002')], NOW);
  assert.equal(withoutMailRefunds(l.spends)[0].amount, 120);
});

test('a reversal can follow both bank alerts without leaving a debit', async () => {
  const l = ledgerWith();
  const ref = '700000200002';
  const text = { from: 'VM-HDFCBK-S', text: swiggy(ref), at: NOW - MIN };
  await importMessages(() => l, async () => [text], NOW);
  importMail(l, [{ ...text, from: 'mail:HDFC', rowId: '2' }]);
  await importMessages(() => l, async () => [{ ...text, text: `Rs.420 debited from A/c XX1234 has been reversed. UPI Ref ${ref}` }], NOW);
  assert.equal(l.spends.length, 0);
});

test('a refund may identify a purchase several weeks back', async () => {
  const l = ledgerWith();
  const buy = 'Spent Rs.700 On HDFC Bank Card 1234 At AMAZON';
  await importMessages(() => l, inbox([buy, NOW - 24 * DAYS], [buy, NOW - DAYS]).read, NOW);
  importMail(l, [{ from: 'mail:HDFC', at: NOW, text: 'Refund of Rs.100 from Amazon credited to your card. Original transaction date: 02-12-2026.' }]);
  assert.deepEqual(l.spends.map((s) => s.amount), [600, 700]);
});

test('only an executed payment counts, and only its product decides where it goes', () => {
  const pairs = [
    ['invest', 'NACH DR Rs 500 towards Jio BlackRock MF', 'NACH debit of Rs 500 towards Jio BlackRock MF returned unpaid'],
    ['invest', 'ECS payment of Rs 500 to LIC MF has been processed', 'ECS SIP debit of Rs 500 to LIC MF bounced'],
    ['loan', 'ACH debit of Rs 500 to Truhome Finance', 'ACH debit of Rs 500 to Truhome Finance unsuccessful'],
    ['loan', 'Rs 500 debited from account towards foreclosure of loan', 'Loan foreclosure quote for Rs 500 on your account'],
    ['loan', 'Rs 500 debited from account for Pay Later bill', 'Pay Later bill of Rs 500 is due on your account'],
    ['loan', 'EMI of Rs 500 billed to your credit card', 'Your transaction of Rs 500 on your card has been converted to EMI'],
    ['insurance', 'SI payment of Rs 500 processed on your card for Aviva Life', 'SI payment of Rs 500 will be processed on your card for Aviva Life'],
    ['insurance', 'Rs 500 debited from bank account for policy renewal premium including GST Rs 32', 'Policy renewal premium of Rs 500 due on your account'],
    ['invest', 'Rs 500 debited from account towards IPO allotment', 'UPI mandate for IPO of Rs 500 successfully executed. Funds blocked in account'],
    ['invest', 'FD of Rs 500 opened from your savings account', 'FD of Rs 500 automatically renewed in your account'],
    ['invest', 'Your RD account has been opened with Rs 500', 'RD account opened with monthly instalment of Rs 500 due on 12-Jan'],
    ['invest', 'Rs 500 debited from account towards APY', 'A/c balance Rs 500. APY enrolment successful'],
    ['invest', 'Rs 500 debited from account for APY contribution', 'APY contribution of Rs 500 will be debited from your account'],
    ['invest', 'Rs 500 debited from account for SSY deposit', 'SSY balance in your account is Rs 500'],
    ['invest', 'Rs 500 debited from account to PPF', 'Rs 500 interest credited to PPF account'],
    ['invest', 'Rs 500 debited from account for NPS Tier I', 'NPS units worth Rs 500 have been allotted to your account'],
    ['bills', 'INR 500 debited via NEFT for advance tax challan', 'Challan generated. Pay INR 500 via NEFT'],
    ['bills', 'Rs 500 debited from account for traffic e-challan', 'Traffic e-challan of Rs 500 generated. Pay now'],
    ['bills', 'Rs 500 debited from account for GST challan', 'GST challan created. Payment of Rs 500 pending in your account'],
    ['bills', 'Rs 500 debited from account towards Income Tax', 'Income tax refund of Rs 500 credited to bank account'],
    ['bills', 'Rs 500 debited from account towards municipal tax', 'Municipal tax Rs 500 due on 01-Jan from your account'],
    ['bills', 'Rs 500 spent on credit card for school fees', 'Rs 500 spent on credit card at School Road Cafe'],
    ['bills', 'Rs 500 paid using credit card for rent via CRED', 'Rent payment of INR 500 due on credit card tomorrow'],
    ['bills', 'Rs 500 paid using credit card for house rent via CRED', 'Rs 500 spent on credit card at Rent A Car'],
    ['travel', 'Bank account debited Rs 500 to FASTag wallet', 'Rs 500 deducted from FASTag wallet for toll at Demo Plaza'],
  ];
  for (const [kind, paid, other] of pairs) {
    const s = read(paid);
    assert.deepEqual([s?.amount, s && placeFor(s)?.kind], [500, kind], paid);
    const different = read(other);
    if (other.includes('spent on credit card at')) assert.ok(different && !different.purpose, other);
    else assert.equal(different, undefined, other);
  }
  for (const line of [
    'UPI mandate of Rs 500 for IPO successfully executed, amount unblocked',
    'ASBA mandate debit of Rs 500: lien released on your account',
    'UPI mandate for Rs 500 has been successfully revoked on your account',
    'Your NACH debit of Rs 500 for SIP did not go through',
    'ECS debit of INR 500 for EMI not done',
    'A/c will not be debited for Rs 500 towards IPO',
    'Your NACH mandate for EMI of Rs 500 is under process. No debit made.',
    'EMI of Rs 500 on your card has not been billed.',
    'ECS debit of Rs 500 for EMI could not be processed',
    'EMI of INR 500 has been received into your bank account.',
    'Your bank received an EMI application for Rs 500 against loan account XX123',
    'EMI of INR 500 received by you in bank account',
    'EMI of INR 500 received from Green Finance into A/c XX123',
    'Your UPI mandate registration is complete for Rs 500. No debit will occur.',
    'NACH Debit of INR 500.00 to LIC successfully presented',
    'NACH debit of INR 500 for an EMI is being processed by your bank',
    'Rs 500 is the EMI amount on your card. No payment has been made.',
    'UPI AutoPay debit of Rs 500 for Netflix was not successful',
    'Payment of Rs 500 on your credit card was not processed',
    'SIP payment of Rs 500 successfully registered on your account',
  ]) assert.equal(read(line), undefined, line);
});

test('a bank fee is spending even if the instruction bounced, and a waiver or warning costs nothing', () => {
  for (const fee of ['finance charges', 'forex mark-up fee', 'annual fee', 'fuel surcharge', 'late payment fee', 'cash advance fee',
    'foreclosure charges', 'NACH return charges', 'ECS bounce charges', 'EMI processing fee']) {
    const s = read(fee + ' of INR 250.00 billed to your credit card');
    assert.deepEqual([s?.merchant, s?.amount, s && countsAsSpent(s)], ['Bank charges, ' + fee.toLowerCase(), 250, true], fee);
    assert.equal(read(fee + ' of INR 250.00 will be billed to your card'), undefined);
    assert.equal(read(fee + ' of INR 250.00 waived on your credit card'), undefined);
  }
  assert.equal(read('Late payment fee of INR 250 has been charged to your Demo Bank credit card. Pay on time to avoid charges.')?.merchant, 'Bank charges, late payment fee');
  assert.equal(read('Late payment fee of Rs 250.00 + GST billed to credit card')?.amount, 250);
  assert.equal(read('INR 250 billed to your credit card as finance charges')?.merchant, 'Bank charges, finance charges');
  assert.equal(read('Rs 500 spent on card at Demo Petrol Pump. Fuel surcharge waived.')?.amount, 500);
  assert.equal(read('NACH debit of Rs 500 failed due to insufficient balance. Bounce charges of Rs 20 debited from A/c XX123')?.amount, 20);
  assert.equal(read('Rs 250 debited from bank account for EMI return charges towards BSE Star MF')?.merchant, 'Bank charges, emi return charges');
  assert.equal(read('Verification code for card payment failed. Bounce charges of Rs 295 debited from A/c'), undefined);
  assert.equal(read('SIP failed. Bounce charges of Rs 295 will be debited from A/c'), undefined);
  assert.equal(read('Rs 500 paid from bank account to Green Club for annual fee')?.merchant, 'Green Club');
  const fee = read('SIP of Rs 5000 Ref 612345671234 failed. NACH return charges of Rs 295 debited from your account.');
  assert.equal(fee?.ref, undefined);
  assert.deepEqual([fee?.merchant, fee?.amount, fee?.repeats], ['Bank charges, nach return charges', 295, undefined]);
  assert.equal(read('SIP of Rs 5000 failed. NACH return charges of Rs 295 may apply to your account.'), undefined);
  assert.equal(read('Rs 295 debited from bank account towards ECS bounce charges')?.merchant, 'Bank charges, ecs bounce charges');
  assert.equal(read('Rs 500 spent on card at CROMA. Annual fee of Rs 250 may apply.')?.merchant, 'Croma');
});

test('the YouTube plan needs this UPI mandate, exact payee and price together', () => {
  const plan = read('UPI Mandate: Sent Rs.149.00 from Demo Bank A/c 1234 To Google India Digital 12/12/26 Ref 612345671234');
  assert.deepEqual([plan?.merchant, plan?.categoryId, plan && keptApart(plan)], ['YouTube', 'other', 'subscription']);
  for (const line of ['Rs 149 debited from account to Google India Digital', 'UPI AutoPay: Rs 199 debited from account to Google India Digital',
    'UPI Mandate: Rs 149 debited from account to Google India Digital Cafe', 'UPI Mandate: Rs 149.25 debited from account to Google India Digital']) {
    assert.notEqual(read(line)?.merchant, 'YouTube', line);
  }
  assert.equal(read('UPI AutoPay of Rs 149 for Google India Digital successfully executed')?.merchant, 'YouTube');
  assert.equal(read('ACH DR Rs 500 towards Example Finance')?.merchant, 'Example Finance');
  assert.equal(read('ACH DR Rs 500 towards Example Finance')?.purpose, undefined);
  assert.equal(read('NACH DR INR 500 to Pine Example')?.merchant, 'Pine Example');
  assert.equal(read('Your UPI AutoPay mandate for Pine Example was executed. Rs 149 debited from A/c XX2345.')?.merchant, 'Pine Example');
  assert.equal(read('Payment of INR 149 for Pine Example via e-mandate ID AB1357 on debit card XX1234 is processed successfully. To manage, visit example.com. T&C apply.')?.merchant, 'Pine Example');
  assert.equal(read('Upcoming payment of INR 149 for Pine Example via e-mandate on debit card XX1234. To manage, visit example.com.'), undefined);
  const unknown = read('UPI AutoPay: Rs 149 debited from account to Pine Example');
  assert.deepEqual([unknown?.merchant, unknown?.purpose, unknown?.needsReview], ['Pine Example', undefined, true]);
});

test('card bills and top ups move money, a payment made with a card or UPI Lite still counts', () => {
  const movement = (text: string) => paymentFromMessage({ from: 'VM-DEMOBK-S', at: AT, text })?.moved;
  for (const target of ['OneCard bill', 'slice credit card dues', 'CRED Club', 'FPL Technologies credit card payment']) {
    assert.equal(movement('Rs 500 debited from account towards ' + target), 'card bill', target);
  }
  for (const target of ['UPI Lite', 'UPI Lite auto top-up', 'Paytm Wallet', 'Amazon Pay balance']) {
    assert.equal(movement('Rs 500 debited from account to ' + target), 'wallet', target);
  }
  const tag = read('Rs 500 debited from account for FASTag wallet via UPI AutoPay');
  assert.deepEqual([tag?.categoryId, tag && countsAsSpent(tag)], ['travel', true]);
  assert.equal(movement('Rs 500 loaded to UPI Lite from bank account'), 'wallet');
  assert.equal(movement('Rs 500 added to your Paytm wallet from bank account'), 'wallet');
  assert.equal(read('Rs 500 debited from UPI Lite to Swiggy')?.merchant, 'Swiggy');
  assert.equal(read('Rs 500 debited for delivery charges on credit card')?.amount, 500);
  assert.equal(read('Rs 500 spent on slice credit card at CROMA')?.merchant, 'Croma');
});

test('a premium can come back, and payouts are neither salary nor a return of a purchase', () => {
  const message = (text: string) => ({ from: 'VM-DEMOBK-S', at: AT, text });
  const refund = refundFromMessage(message('Premium refund of Rs 500 credited to your account from HDFC Life'));
  assert.deepEqual([refund?.merchant, refund?.amount], ['HDFC Life', 500]);
  assert.equal(refundFromMessage(message('Policy premium refund of Rs 500 credited to your account from HDFC Life'))?.merchant, 'HDFC Life');
  assert.equal(refundFromMessage(message('Premium refund of Rs 500 from HDFC Life is pending')), undefined);
  assert.equal(refundFromMessage(message('Premium refund of Rs 500 from HDFC Life not yet credited')), undefined);
  assert.equal(refundFromMessage(message('Premium refund of Rs 500 initiated by HDFC Life')), undefined);
  for (const word of ['Dividend', 'Redemption proceeds', 'Cashback', 'Salary']) {
    const m = message(word + ' of Rs 500 credited to your bank account by NEFT from Amazon Ltd');
    assert.equal(spendFromMessage(m), undefined, word);
    assert.equal(refundFromMessage(m), undefined, word);
    assert.equal(creditFromMessage(m)?.salary, word === 'Salary' ? true : undefined, word);
  }
});

test('paid thru an account identifies a debit, while a bare mobile banking reference cannot identify a lender', () => {
  const school = read('Rs.820.00 paid thru A/C XX3456 on 12-12-26 10:12:00 to PINE DEMO PUBLIC SCHOOL, UPI Ref 676543211234. If not done, SMS BLOCKUPI.', 'VM-CANBNK-S');
  assert.deepEqual([school?.amount, school?.merchant, school?.purpose, school?.ref], [820, 'Pine Demo Public School', 'bills', '676543211234']);
  assert.equal(read('Rs.820 paid thru A/C XX3456 to Pine Demo School failed.'), undefined);
  assert.equal(read('Rs.820 paid thru our app for your order.'), undefined);
  const unnamed = read('A/c *4456 Debited for Rs:820.00 by Mob Bk ref no 676543211234 Avl Bal Rs:1600.00.', 'VM-UNIONB-S');
  assert.deepEqual([unnamed?.merchant, unnamed?.purpose, unnamed?.needsReview], ['Unknown payee', undefined, true]);
});

test('a biller receiving the payment is not a refund to the customer', async () => {
  const l = ledgerWith();
  await importMessages(() => l, mail(
    ['VM-HDFCBK-S', 'Sent Rs.1106 From HDFC Bank A/C *4321 To Bangalore Electricity Supply Ref 612342341100', NOW - MIN],
    ['VM-BESCOM-S', 'Recharge successful! Rs.1,106 received for account 45XXXXXX. Validity 28 days. Thank you for choosing BESCOM.', NOW],
  ), NOW);
  assert.deepEqual(l.spends.map((s) => [s.merchant, s.amount]), [['BESCOM', 1106]]);
  await importMessages(() => l, mail(['VM-HDFCBK-S', 'Rs.1106 credited to your A/C *4321 from BESCOM.', NOW]), NOW);
  assert.equal(l.spends[0].amount, 0);
});

const unnamed = { from: 'VM-UNIONB-S', text: 'A/c *5507 Debited for Rs:1353.00 by Mob Bk ref no 656125210033', at: NOW - MIN };

test('a single unnamed debit can pay a card or a lender, only for a confirmed amount that day', async () => {
  const card = { from: 'VM-YESBNK-S', text: 'Payment of INR 1353 received on your Credit Card XX4471.', at: NOW };
  const loan = { from: 'VM-LZYPAY-S', text: 'Payment of Rs 1353 received towards your LazyPay bill.', at: NOW };
  for (const receipt of [card, loan]) {
    for (const pair of [[unnamed, receipt], [receipt, unnamed]]) {
      const l = ledgerWith();
      for (const m of pair) await importMessages(() => l, async () => [m], NOW);
      assert.deepEqual(l.spends.filter(countsAsSpent), []);
      assert.deepEqual(l.spends.map((s) => [s.merchant, s.purpose, s.ref]), receipt === loan ? [['LazyPay', 'loan', '656125210033']] : []);
    }
  }
  for (const receipt of [{ ...card, at: NOW - DAYS }, { ...card, text: card.text.replace('1353', '1352') }, { ...loan, text: 'Your LazyPay bill is paid.' }]) {
    const l = ledgerWith();
    await importMessages(() => l, async () => [unnamed, receipt], NOW);
    assert.equal(l.spends.filter(countsAsSpent).length, 1);
  }
  const l = ledgerWith();
  await importMessages(() => l, async () => [unnamed, { ...unnamed, text: unnamed.text.replace('0033', '0034') }, card], NOW);
  assert.equal(l.spends.length, 2);
});

test('a transfer and a reversal keep both bank movements even when the credit is read first', async () => {
  const debit = { from: 'VM-HDFCBK-S', at: NOW - 2 * MIN, text: swiggy('656125210033') };
  for (const bank of ['VM-FEDBNK-S', 'VM-HDFCBK-S']) {
    const credit = { from: bank, at: NOW - MIN, text: 'Rs.420 credited to your A/c XX5678 UPI Ref 656125210033' };
    for (const pair of [[debit, credit], [credit, debit]]) {
      const l = ledgerWith();
      l.tell(['HDFC', 'Federal'].map((account) => ({ account, amount: 1000, kind: 'balance', at: '2026-12-25T10:00:00' })));
      for (const msg of [...pair, ...pair]) await importMessages(() => l, async () => [msg], NOW);
      const balances = accountsNow(l.told, l.spends, new Date(NOW)).banks;
      assert.equal(l.spends.length, 0);
      assert.equal(balances.find((b) => b.account === 'HDFC')?.amount, bank === debit.from ? 1000 : 580);
      assert.equal(balances.find((b) => b.account === 'Federal')?.amount, bank === debit.from ? 1000 : 1420);
    }
    const l = ledgerWith();
    await importMessages(() => l, async () => [debit, { ...credit, text: credit.text.replace('420', '419') }], NOW);
    assert.equal(l.spends.length, 1);
  }
});

test('refunds follow a bank reference, a named order, or the exact sum before guessing by recency', async () => {
  const bank = 'VM-ICICIT-S';
  const purchases: [string, string, number][] = [
    [bank, 'Spent Rs.1899 on Credit Card XX1234 at MYNTRA. UPI Ref 611111111111', NOW - 7 * DAYS],
    [bank, 'Spent Rs.1207 on Credit Card XX1234 at MYNTRA.', NOW - 2 * DAYS],
    ['VM-MYNTRA-S', 'Your order for "Denim Jacket" worth Rs.1899 is confirmed. Order ID J12345.', NOW - 7 * DAYS + MIN],
  ];
  for (const [detail, amount, expected] of [
    ['UPI Ref 611111111111', 1207, [692, 1207]],
    ['Order ID J12345', 1207, [692, 1207]],
    ['"Denim Jacket"', 1207, [692, 1207]],
    ['', 1207, [1899, 0]],
    // A documented order that had time to arrive is likelier to have been returned than a later swipe.
    ['', 600, [1299, 1207]],
    ['Order ID K45678', 600, [1899, 1207]],
  ] as const) {
    const l = ledgerWith();
    const batch = mail(...purchases, [bank, `Refund of Rs.${amount} from MYNTRA has been credited to your card. ${detail}`, NOW]);
    await importMessages(() => l, batch, NOW);
    await importMessages(() => l, batch, NOW);
    assert.deepEqual(l.spends.map((s) => s.amount), expected, detail);
  }
});

test('two same-size refunds on adjacent days pair with their own dated emails in either order', async () => {
  const purchase = (n: number) => ({ from: 'VM-HDFCBK-S', text: `Spent Rs.${n} on Credit Card XX1234 at AMAZON`, at: NOW - (n / 100) * DAYS });
  const credits = [1, 2].map((i) => ({ from: 'VM-HDFCBK-S', text: `Refund of Rs 40 from AMAZON credited to your card. Ref 62222222222${i}`, at: NOW - i * DAYS }));
  const letters = credits.map((m, i) => ({ ...m, from: 'mail:HDFC', text: `Refund of Rs 40 from AMAZON credited to your card. Original transaction date: ${18 - i}-12-2026`, at: m.at + MIN }));
  for (const order of [[...credits, ...letters], [...letters, ...credits]]) {
    const l = ledgerWith();
    await importMessages(() => l, async () => [purchase(800), purchase(900), purchase(500)], NOW);
    for (const message of [...order, ...order]) await importMessages(() => l, async () => [message], NOW);
    assert.deepEqual(withoutMailRefunds(l.spends).map((s) => s.amount), [760, 860, 500]);
  }
});

test('a repeated alert has the same remaining limit, two equal orders use up more of it', async () => {
  const first = { rowId: 'a', from: 'VM-ICICIT-S', text: 'INR 600.83 spent using ICICI Bank Card XX9005 on 26-Dec-26 on ZOMATO. Avl Limit: INR 61,710.65.', at: NOW - MIN };
  const again = { ...first, rowId: 'b', at: NOW - 37000 };
  for (const pair of [[first, again], [again, first]]) {
    const l = ledgerWith();
    for (const m of pair) await importMessages(() => l, async () => [m], NOW);
    assert.deepEqual(l.spends.map((s) => s.amount), [601]);
    await importMessages(() => l, async () => [{ ...again, rowId: 'c', text: again.text.replace('61,710.65', '61,109.82') }], NOW);
    assert.equal(l.spends.length, 2);
  }
});

test('two bank refunds of the same amount days apart are distinct even without references', async () => {
  const l = ledgerWith();
  const bank = 'VM-ICICIT-S';
  const refund = 'Refund of Rs 90 from SWIGGY has been credited to your Credit Card XX1234.';
  const batch = mail([bank, 'Spent Rs.500 using Credit Card XX1234 at SWIGGY', NOW - 8 * DAYS],
    [bank, refund, NOW - 3 * DAYS], [bank, refund, NOW]);
  await importMessages(() => l, batch, NOW);
  await importMessages(() => l, batch, NOW);
  assert.equal(l.spends[0].amount, 320);
});

test('a new reading cannot discard a debit the person already corrected', async () => {
  const l = ledgerWith();
  await importMessages(() => l, async () => [unnamed], NOW);
  l.spends[0] = { ...l.spends[0], categoryId: 'travel', needsReview: false };
  const back = { ...unnamed, text: 'Rs.1353 credited to your A/c XX5507 UPI Ref 656125210033' };
  await importMessages(() => l, async () => [unnamed, back], NOW);
  assert.equal(l.spends[0]?.categoryId, 'travel');
});

test('a date-only letter just after midnight does not turn a late dinner into a different payment at noon', async () => {
  const text = { rowId: '1', from: 'VM-HDFCBK-S', text: 'Spent Rs.500 on Credit Card XX1234 at SWIGGY on 25-Dec-26', at: Date.parse('2026-12-25T22:17:00') };
  const letter = { ...text, rowId: '2', from: 'mail:HDFC', at: Date.parse('2026-12-26T00:17:00') };
  for (const pair of [[text, letter], [letter, text]]) {
    const l = ledgerWith();
    for (const m of pair) await importMessages(() => l, async () => [m], NOW);
    assert.deepEqual(l.spends.map((s) => s.at), ['2026-12-25T22:17:00']);
  }
  const l = ledgerWith();
  await importMessages(() => l, async () => [text, { ...letter, text: letter.text + ' 12:00:00' }], NOW);
  assert.equal(l.spends.length, 2);
});

test('a reversal does not also refund a different purchase at the same shop', async () => {
  const l = ledgerWith();
  await importMessages(() => l, mail(
    ['VM-HDFCBK-S', swiggy('611111111111'), NOW - DAYS],
    ['VM-HDFCBK-S', swiggy('622222222222'), NOW - MIN],
    ['VM-HDFCBK-S', 'Rs 420 credited to your account as reversal from SWIGGY. UPI Ref 622222222222', NOW],
  ), NOW);
  assert.deepEqual(l.spends.map((s) => [s.ref, s.amount]), [['611111111111', 420]]);
});

test('an upgrade repairs a false bill refund and old duplicate card alerts, keeping an edited payment', async () => {
  const first = { rowId: 'A', from: 'VM-ICICIT-S', text: 'INR 600.83 spent using ICICI Bank Card XX9005 on 26-Dec-26 on ZOMATO. Avl Limit: INR 61,710.65.', at: NOW - MIN };
  const second = { ...first, rowId: 'B', at: first.at + 23000 };
  const bill = { from: 'VM-HDFCBK-S', text: 'Sent Rs.1106 From HDFC Bank A/C *4321 To BESCOM Ref 612342341100', at: NOW - DAYS };
  const receipt = { from: 'VM-BESCOM-S', text: 'Recharge successful! Rs.1,106 received for account 45XXXXXX. Thank you for choosing BESCOM.', at: NOW - DAYS + MIN };
  const edited = { ...spendFromMessage(unnamed)!, needsReview: false, categoryId: 'groceries', amount: 1253, refunded: { amount: 100, ids: [receipt.at + '-100'] } };
  const l = ledgerWith({ readBy: READER - 1, messagesReadAt: NOW - MIN, spends: [
    { ...spendFromMessage(bill)!, amount: 0, refunded: { amount: 1106, ids: [receipt.at + '-1106'] } },
    spendFromMessage(first)!, spendFromMessage(second)!, edited,
  ] });
  await importMessages(() => l, async () => [first, second, bill, receipt, unnamed], NOW);
  assert.deepEqual(l.spends.map((s) => s.amount), [1106, 601, 1253]);
  assert.equal(l.spends[2].categoryId, 'groceries');
});
