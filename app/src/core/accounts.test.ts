import { toldBy } from './toldBy.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { accountsNow, freeToSave, hasForeignSpend, keptOf, leaving, limitUsed, minimumAdds, paidFrom, remember, usualBank } from './accounts.ts';
import { accountIn } from './banks.ts';
import { spendFromMessage, type Message } from './bankMessages.ts';
import type { Spend, Told } from './types.ts';

const at = (iso: string) => new Date(iso).getTime();
const sms = (from: string, text: string, when = '2027-01-06T19:40:00'): Message => ({ from, text, at: at(when) });
const brief = (m: Message) => toldBy(m).map((t) => [t.kind, t.account, t.amount, ...(t.due ? [t.due, t.least] : [])].join(' ')).join('; ');

// Invented people, numbers and shops, in the wording banks use.
const SAID: [string, string, string][] = [
  ['AD-HDFCBK-S', 'Sent Rs.640.00 From HDFC Bank A/C *7316 To DEMO TIFFIN CENTRE On 04/01/27 Ref 700412345601 Not You? Call 18000000000/SMS BLOCK UPI to 7300000000', ''],
  ['VM-SBIUPI-S', 'Dear UPI user A/C X7316 debited by 640.0 on date 04Jan27 trf to DEMO TIFFIN Refno 700412345602. If not u? call 18000000000. -SBI', ''],
  ['VM-ICICIT-S', 'ICICI Bank Acct XX316 debited for Rs 640.00 on 04-Jan-27; DEMO TIFFIN credited. UPI:700412345603. Call 18000000 for dispute. SMS BLOCK 316 to 9200000000.', ''],
  ['JD-IDFCFB-S', 'Your A/c XX7316 debited by Rs. 640.00 on 04/01/27; DEMO TIFFIN credited. RRN 700412345605. Available balance Rs. 18,205.40. Team IDFC FIRST Bank', 'balance IDFC First 18205'],
  ['VM-BOBTXN-S', 'Rs.640.00 Dr. from A/C XX7316 and Cr. to demotiffin@examplebank. Ref:700412345606. AvlBal:Rs18205.40(2027:01:04 13:05:11). Not you? Call 18000000000-BOB', 'balance Bank of Baroda 18205'],
  ['VM-PNBSMS-S', 'A/c X7316 credited for INR 900.00 on 04-01-2027 by Demo Friend thru UPI.Avl INR 19105.40(UPI:700412345608).-PNB', 'balance PNB 19105'],
  ['VM-CANBNK-S', 'Dear Customer, Acct XXX316 Dr. INR 640.00 on 04/01/27 to DEMO TIFFIN; UPI: 700412345609; Bal INR 18,205.40.Not you? SMS BLOCKUPI to 9000000000-CanaraBank', 'balance Canara 18205'],
  ['VM-UNIONB-S', 'Union Bank of India A/c*7316 Dr Rs640.00 on 04-01-27 13:05 by MB 7004123456 DEMO TIFFIN, Bal Rs18205.40 Not U?Call 18000000', 'balance Union Bank 18205'],
  ['VM-HDFCBK-S', 'Update! INR 72,500.00 deposited in HDFC Bank A/c XX7316 on 31-DEC-26 for NEFT Cr-DEMO0000001-SAMPLE WORKS PVT LTD.Avl bal INR 90,705.40. Cheque deposits in A/C are subject to clearing', 'balance HDFC 90705'],
  ['VM-ICICIB-S', 'ICICI Bank Acc XX316 debited Rs. 5,250.00 on 05-Jan-27 InfoACH*DEMO FINANCE EMI.Avl Bal Rs. 1,12,955.40.To dispute call 18000000', 'balance ICICI 112955'],
  ['VM-SBIINB-S', 'Dear Customer, transaction number 7004 for Rs.1,180.00 by SBI Debit Card 7316 done at DEMO STORE on 05Jan27 at 18:22:09. Your updated available balance is Rs.17,025.40. If not done by you, call 18000000000', 'balance SBI 17025'],
  ['VM-INDUSB-S', 'Your A/C 2017***907316 has Avl BAL of INR 15,025.40 as on 06/01/27 04:10 AM. - IndusInd Bank', 'balance IndusInd 15025'],
  ['VM-FEDBNK-S', 'Hi, txn of Rs. 9500.00 using card XX**7316 failed due to insufficient funds. Current Bal: Rs.1025.40. Call 18000000000 if txn not initiated by you -Federal Bank', 'balance Federal 1025'],
  ['VM-AXISBK-S', 'Your A/c XX7316 debited for Rs.590.00 on 06-Jan-27 towards charges. Avl Bal INR -120.50', 'balance Axis -120'],
  ['VM-HDFCBK-S', 'Spent Rs.1,349.00 On HDFC Bank Card 4082 At ..DEMO BOOKS On 2027-01-06:19:40:12.Not You? To Block+Reissue Call 18000000000/SMS BLOCK CC 4082 to 7300000000', ''],
  ['VM-SBICRD-S', 'Rs.1,349.00 spent on your SBI Credit Card ending with 4082 at DEMO BOOKS on 06-01-27. Your available limit is Rs.83,651.00. If not done by you, call 39000000.', 'limit SBI Card 82 83651'],
  ['VM-ICICIT-S', 'INR 1,349.00 spent using ICICI Bank Card XX4082 on 06-Jan-27 on DEMO BOOKS. Avl Limit: INR 1,83,651.00. If not you, call 18000000/SMS BLOCK 4082 to 9200000000.', 'limit ICICI 82 183651'],
  ['VM-AXISBK-S', 'Spent INR 1349\nAxis Bank Card no. XX4082\n06-01-27 19:40:12 IST\nDEMO BOOKS\nAvl Limit: INR 83651.5\nNot you? SMS BLOCK 4082 to 9900000000', 'limit Axis 82 83652'],
  ['VM-HDFCBK-S', 'HDFC Bank Credit Card XX4082 Statement: Total due: Rs.16,349.00 Min.due: Rs.820.00 Pay by 26-01-2027 View: https://example.invalid/s', 'bill HDFC 82 16349 2027-01-26 820'],
  ['VM-SBICRD-S', 'E-statement of SBI Credit Card ending XX82 dated 06/01/2027 has been mailed. If not received, SMS ENRS to 5600000. Total Amt Due Rs 16349; Min Amt Due Rs 820; Payable by 26/01/2027.', 'bill SBI Card 82 16349 2027-01-26 820'],
  ['VM-ICICIB-S', 'Total Due INR 16349.00 & Min Due INR 820 to be paid by 26-Jan-27 on ICICI Bank Credit Card XX4082. Non-payment attracts charges.', 'bill ICICI 82 16349 2027-01-26 820'],
  ['VM-AXISBK-S', 'Payment of INR 16349.00 for Axis Bank Credit Card no. XX4082 is due on 26-01-27 with minimum amount due of INR 820. Ignore if paid.', 'bill Axis 82 16349 2027-01-26 820'],
  ['VM-AMEXIN-S', 'Dear Customer, your statement for AMEX Card **********64082 has been generated. Min payment Rs.820.00/total payment Rs.16,349.00 is due by 26/01/27.', 'bill Amex 82 16349 2027-01-26 820'],
  ['VM-BOBCRD-S', 'Statement for BOBCARD **4082 for JAN27 is generated. Pay Total: Rs 16349.5 or Min Due: Rs 820 by 26-01-27. Know more: example.invalid/pay', 'bill BOBCARD 82 16350 2027-01-26 820'],
  ['VM-HDFCBK-S', 'DEAR HDFCBANK CARDMEMBER, PAYMENT OF Rs. 16349.00 RECEIVED TOWARDS YOUR CREDIT CARD ENDING WITH 4082 ON 20-1-2027.YOUR AVAILABLE LIMIT IS RS. 100000.00', 'limit HDFC 82 100000; paid HDFC 82 16349'],
  ['VM-AMEXIN-S', 'Thank you for making a payment of INR 16,349.00 towards your Amex Card ending 4082. It will reflect in 24 hours.', 'paid Amex 82 16349'],
];

test('reads the balance, card limit, bill and card payment that banks already send', () => {
  for (const [from, text, want] of SAID) assert.equal(brief(sms(from, text)), want, text.slice(0, 60));
});

test('takes nothing from an advert, a stranger, a wallet, a one-time password or a minimum balance rule', () => {
  const none: [string, string][] = [
    ['VM-HDFCBK-P', 'Your A/c XX7316 has Avl Bal INR 90,705.40. Invest now!'],
    ['VK-DEMOXX-S', 'Your A/c XX7316 has Avl Bal INR 90,705.40'],
    ['+919800000000', 'HDFC Bank: Avl Bal INR 90,705.40'],
    ['VM-ICICIB-S', 'Your FASTag wallet balance is Rs. 250.00'],
    ['VM-SBIINB-S', 'OTP for your txn is 123456. Avl Bal Rs 500'],
    ['VM-AXISBK-S', 'Please maintain an average balance of Rs. 12,000 in your A/c XX7316'],
  ];
  for (const [from, text] of none) assert.equal(brief(sms(from, text)), '', text);
});

test('a payment knows what it left, and paying the card from the bank is the bank’s side of it', () => {
  const left = (from: string, text: string) => spendFromMessage(sms(from, text))?.account;
  assert.equal(left(...(SAID[0].slice(0, 2) as [string, string])), 'HDFC');
  assert.equal(left(...(SAID[14].slice(0, 2) as [string, string])), 'HDFC 82');
  assert.equal(left(...(SAID[15].slice(0, 2) as [string, string])), 'SBI Card 82');
  assert.equal(accountIn('VM-ICICIB-S', 'ICICI Bank Acct XX316 debited for Rs 6,320.00 towards your ICICI Bank Credit Card XX4082'), 'ICICI');
});

const pay = (amount: number, when: string, account?: string, more: Partial<Spend> = {}): Spend => ({ id: when, at: when, merchant: 'Demo', amount, categoryId: 'food', source: 'sms', ...(account && { account }), ...more });
const T: Told[] = [
  { kind: 'balance', account: 'IDFC First', at: '2026-12-20T10:00:00', amount: 20_000 },
  { kind: 'bill', account: 'SBI Card 82', at: '2026-12-18T09:00:00', amount: 6000, least: 300, due: '2027-01-05' },
];
const now = new Date('2026-12-26T18:00:00');

test('what was paid after the last balance comes off it, and says so', () => {
  const told = accountsNow(T, [pay(100, '2026-12-19T10:00:00', 'IDFC First')], now);
  assert.deepEqual([told.inBank, told.banks[0].worked], [20_000, false]);
  const later = accountsNow(T, [pay(500, '2026-12-22T10:00:00', 'IDFC First'), pay(200, new Date('2026-12-23T10:00:00').toISOString(), undefined, { source: 'voice' }), pay(900, '2026-12-24T10:00:00', 'SBI Card 82'), pay(700, '2026-12-31T18:00:00', undefined, { source: 'plan' })], now);
  assert.deepEqual([later.inBank, later.banks[0].worked, later.onCards], [19_300, true, 6900]);
  assert.deepEqual(later.next, { left: 6000, due: '2027-01-05', least: 300 });
});

test('a card bill is settled by the card’s own message, or by the bank paying exactly that much, and never twice', () => {
  const card: Told = { kind: 'paid', account: 'SBI Card 82', at: '2026-12-22T10:00:00', amount: 6000 };
  const bank: Told = { kind: 'bill paid', account: 'IDFC First', at: '2026-12-22T09:59:00', amount: 6000 };
  for (const paid of [[card], [bank], [card, bank]]) assert.equal(accountsNow([...T, ...paid], [], now).onCards, 0);
  assert.equal(accountsNow([...T, bank], [], now).inBank, 14_000);
  assert.equal(accountsNow([...T, { ...card, amount: 2000 }], [], now).next?.left, 4000);
});

test('without a bill, paying the card takes nothing off what was bought on it this month', () => {
  const told: Told[] = [{ kind: 'limit', account: 'ICICI 05', at: '2026-12-24T10:00:00', amount: 90_000 }, { kind: 'paid', account: 'ICICI 05', at: '2026-12-16T10:00:00', amount: 24_000 }];
  const [card] = accountsNow(told, [pay(400, '2026-12-10T10:00:00', 'ICICI 05'), pay(300, '2026-12-20T10:00:00', 'ICICI 05')], now).cards;
  assert.deepEqual([card.owed, card.since, card.billed], [700, 700, false]);
});

test('one payment from the bank settles one of two equal bills, and a refund comes back once', () => {
  const second: Told = { kind: 'bill', account: 'HDFC 11', at: '2026-12-18T09:00:00', amount: 6000, due: '2027-01-07' };
  const bank: Told = { kind: 'bill paid', account: 'IDFC First', at: '2026-12-22T09:59:00', amount: 6000 };
  assert.equal(accountsNow([...T, second, bank], [], now).onCards, 6000);
  const back: Told = { kind: 'in', account: 'IDFC First', at: '2026-12-24T10:00:00', amount: 500 };
  const returned = pay(0, '2026-12-22T10:00:00', 'IDFC First', { shared: { paid: 500, people: 1 }, refunded: { amount: 500, ids: ['a'] } });
  assert.equal(accountsNow([...T, back], [returned], now).inBank, 20_000);
});

test('reading a message again changes nothing, and a newer number replaces the older one', () => {
  const once = remember([], T);
  assert.deepEqual(remember(once, T), once);
  const newer: Told = { kind: 'balance', account: 'IDFC First', at: '2026-12-25T10:00:00', amount: 9000 };
  assert.equal(remember(once, [newer]).filter((r) => r.kind === 'balance').length, 1);
  assert.equal(accountsNow(remember(once, [newer]), [], now).inBank, 9000);
  // Late is not newer.
  assert.deepEqual(remember(remember(once, [newer]), T).filter((r) => r.kind === 'balance'), [newer]);
});

test('a typed balance gives way when the bank speaks', () => {
  const typed: Told = { kind: 'balance', account: '', at: '2026-12-24T10:00:00', amount: 5000 };
  assert.equal(accountsNow(remember([], [typed]), [pay(100, '2026-12-25T10:00:00')], now).inBank, 4900);
  assert.deepEqual(remember([typed], [T[0]]).map((r) => r.account), ['IDFC First']);
  assert.equal(usualBank([pay(1, '2026-12-01T10:00:00', 'HDFC'), pay(1, '2026-12-02T10:00:00', 'HDFC'), pay(1, '2026-12-02T10:00:00', 'SBI Card 82')]), 'HDFC');
});

test('free is the bank less everything that already has a job, and spending from a budget doesn’t change it', () => {
  const of = (spends: Spend[], budgets: number, wallet: number, cushion = 0) => { const a = accountsNow(T, spends, now); return freeToSave(a.inBank!, a.onCards, 299, budgets, wallet, cushion); };
  const before = of([], 4190, 1000);
  assert.deepEqual(before, { bank: 20_000, card: 6000, coming: 299, budgets: 4190, goal: 1000, cushion: 0, free: 8511 });
  assert.equal(of([pay(500, '2026-12-26T12:00:00', 'IDFC First')], 3690, 1000).free, before.free);
  // The wallet holds what the bank really has for it, and is never a reason to be short.
  assert.deepEqual([of([], 4190, 15_000).goal, of([], 4190, 15_000).free], [9511, 0]);
  // When it runs short, Free goes first, then the wallet, and the cushion last.
  assert.deepEqual([of([], 4190, 6000, 5000), of([], 9000, 6000, 5000)].map((f) => [f.goal, f.cushion, f.free]), [[4511, 5000, 0], [0, 4701, 0]]);
  assert.deepEqual([of([], 20_000, 15_000, 5000)].map((f) => [f.goal, f.cushion, f.free]), [[0, 0, -6299]]);
});

test('each account knows what leaves it next, and a card keeps what renews on it for its own bill', () => {
  const hdfc: Told = { kind: 'balance', account: 'HDFC', at: '2026-12-19T10:00:00', amount: 9000 };
  const soon = (merchant: string, amount: number, inDays: number, account?: string) => ({ key: merchant, merchant, amount, inDays, on: new Date(2026, 11, 26 + inDays), ...(account && { account }) });
  const plans = [soon('Rent', 9000, 6), soon('Music', 119, 14, 'HDFC'), soon('Video', 299, 1, 'SBI Card 82'), soon('Yearly plan', 999, 200)];
  const names = (account: string, told: Told[]) => leaving(account, accountsNow(told, [], now), plans, told, now).map((x) => [x.name, x.amount, x.inDays]);
  // Nothing says which bank they come from, so the bill and the rent leave the one that spoke last.
  assert.deepEqual([names('IDFC First', [...T, hdfc]), names('HDFC', [...T, hdfc])], [[['Rent', 9000, 6], ['SBI Card 82', 6000, 10]], [['Music', 119, 14]]]);
  // The bank that paid the last bill pays the next one.
  const before: Told = { kind: 'bill paid', account: 'HDFC', at: '2026-12-04T10:00:00', amount: 5200 };
  assert.deepEqual(names('HDFC', [...T, hdfc, before]), [['SBI Card 82', 6000, 10], ['Music', 119, 14]]);
});

test('a card says what the minimum would add, how much of its limit is used, and what is on the next bill', () => {
  const shared = pay(580, '2026-12-19T12:00:00', 'SBI Card 82', { shared: { paid: 1740, people: 3 } });
  const told: Told[] = [...T, { kind: 'limit', account: 'SBI Card 82', at: '2026-12-24T10:00:00', amount: 12_260 }];
  const a = accountsNow(told, [pay(60, '2026-12-23T09:00:00'), shared], now);
  const [card] = a.cards;
  assert.deepEqual([card.since, card.bought.map(keptOf), card.owed, limitUsed(card)], [1740, [1740], 7740, 0.387]);
  assert.equal(minimumAdds(card.bill!), 240);
  // Once part of it is paid, the least is no longer known.
  const part = accountsNow([...told, { kind: 'paid', account: 'SBI Card 82', at: '2026-12-22T10:00:00', amount: 2000 }], [], now).cards[0];
  assert.deepEqual([part.bill, minimumAdds(part.bill!)], [{ left: 4000, due: '2027-01-05' }, undefined]);
  assert.deepEqual(paidFrom('IDFC First', a, [pay(60, '2026-12-23T09:00:00'), shared], now).map((s) => s.amount), [60]);
});

test('a delayed email and a text pay the card once, even when the bill loads last', () => {
  const bank: Told = { account: 'IDFC First', kind: 'bill paid', at: '2026-12-22T08:00:00', amount: 1200 };
  const card: Told = { ...bank, account: 'SBI Card 82', kind: 'paid' };
  const letter = (r: Told): Told => ({ ...r, via: 'mail', at: '2026-12-22T11:00:00' });
  for (const order of [[...T, bank, card, letter(bank), letter(card)], [letter(card), letter(bank), bank, card, ...T]]) {
    const kept = order.reduce<Told[]>((all, t) => remember(all, [t]), []);
    const result = accountsNow(kept, [], now);
    assert.deepEqual([result.inBank, result.onCards], [18800, 4800]);
  }
});

test('two equal credits with different UPI references survive a delayed email and replay', () => {
  const credit = (ref: string, from: string, hour: string) => toldBy(sms(from, `INR 500 credited to A/c XX1234 UPI Ref ${ref}`, '2026-12-22T' + hour + ':00:00'));
  const a = credit('666666666661', 'VM-IDFCFB-S', '08');
  const b = credit('666666666662', 'mail:IDFC First', '08');
  const echo = credit('666666666661', 'mail:IDFC First', '11');
  for (const order of [[...a, ...b, ...echo], [...echo, ...b, ...a]]) {
    const kept = order.reduce<Told[]>((all, t) => remember(all, [t]), T);
    assert.deepEqual(kept.filter((t) => t.kind === 'in').map((t) => t.at.slice(11, 13)), ['08', '08']);
    assert.equal(accountsNow(remember(kept, order), [], now).inBank, 21000);
  }
});

test('spent from a card with a bank balance is debit, spent on a card with a limit is credit', () => {
  assert.equal(accountIn('VM-HDFCBK-S', 'Spent Rs.220 From HDFC Bank Card x2234 At SHOP Bal Rs.2900'), 'HDFC');
  assert.equal(accountIn('VM-HDFCBK-S', 'Spent Rs.220 On HDFC Bank Card x2234 At SHOP Avl Limit Rs.2900'), 'HDFC 34');
});

test('a total offered alongside the minimum is a card bill, a bare total is not', () => {
  const bill = 'ICICI Bank Credit Card XX8018 Statement is sent to your email. Total of Rs 18,277.00 or minimum of Rs 914.00 is due by 11-DEC-26.';
  assert.equal(brief(sms('VM-ICICIB-S', bill)), 'bill ICICI 18 18277 2026-12-11 914');
  assert.equal(brief(sms('VM-ICICIB-S', bill.replace(' or minimum of Rs 914.00', ''))), '');
});

test('yesterday closes at midnight and today’s balance only includes payments through delivery', () => {
  const when = '2026-12-06T08:00:00';
  const old = toldBy(sms('VM-HDFCBK-S', 'Available Bal in HDFC Bank A/c XX4321 as on yesterday:05-DEC-26 is INR 12,345.00', when));
  const today = toldBy(sms('VM-INDBNK-S', 'Avl Bal in A/c XX3382 as on 06-12-2026 is Rs 1,783.00.', when));
  const purchases = (bank: string) => [pay(100, '2026-12-05T21:00:00', bank), pay(200, '2026-12-06T00:00:00', bank), pay(300, '2026-12-06T10:00:00', bank)];
  const thatDay = new Date('2026-12-06T18:00:00');
  assert.equal(accountsNow(old, purchases('HDFC'), thatDay).inBank, 11845);
  assert.equal(accountsNow(today, purchases('Indian Bank'), thatDay).inBank, 1483);
  for (const date of ['31-11-2026', '07-12-2026']) assert.deepEqual(toldBy(sms('VM-HDFCBK-S', `Avl Bal in A/c XX4321 as on ${date} is Rs 900`, when)), []);
});

test('a foreign card purchase marks the month even after a bill, without adding foreign units to rupees', () => {
  const when = '2026-12-13T20:00:00';
  const bank = (line: string) => sms('VM-ICICIT-S', line, when);
  const text = 'THB 8,450.00 spent using ICICI Bank Card XX8018 on 13-Dec-26 on AGODA.COM HOTEL RESERVAT.';
  const facts = toldBy(bank(text));
  assert.equal(spendFromMessage(bank(text)), undefined);
  assert.deepEqual(facts.map((r) => [r.kind, r.account, r.amount]), [['foreign', 'ICICI 18', 8450]]);
  const bill = toldBy(sms('VM-ICICIT-S', 'ICICI Bank Credit Card XX8018 Total due: Rs 19000 Pay by 01-Jan-27', '2026-12-20T10:00:00'));
  const all = remember(facts, bill);
  assert.ok(hasForeignSpend(all, now));
  assert.equal(hasForeignSpend(all, new Date('2026-11-30')), false);
  assert.equal(accountsNow(all, [], now).onCards, 19000);
  for (const other of [text.replace('THB', 'INR'), 'OTP: ' + text, text + ' Transaction declined.', text.replace('spent', 'will be spent')]) {
    assert.equal(hasForeignSpend(toldBy(bank(other)), now), false);
  }
});

test('an ATM withdrawal covers later cash told by voice, up to the amount withdrawn', () => {
  const cash = pay(500, '2026-12-21T08:00:00', 'IDFC First', { merchant: 'ATM cash' });
  const voice = (amount: number, day: number) => pay(amount, `2026-12-${day}T14:00:00`, undefined, { source: 'voice' });
  const rows = [voice(300, 24), voice(300, 22), cash, voice(100, 20)];
  const a = accountsNow(T, rows, now);
  assert.equal(a.inBank, 19100);
  assert.deepEqual(paidFrom('IDFC First', a, rows, now).map((s) => s.at), [rows[0].at, cash.at, rows[3].at]);
  assert.equal(accountsNow(T, [cash, { ...voice(300, 22), account: 'IDFC First' }], now).inBank, 19200);
});

test('a reversal request counts only when the bank puts the money back', () => {
  const note = (state: string) => sms('VM-HDFCBK-S', 'Reversal of Rs 420 ' + state + '. UPI Ref 623412345678');
  assert.equal(brief(note('requested')), '');
  assert.equal(brief(note('credited to your account')), 'in HDFC 420');
});

test('a balance counted below zero is not known, and one the bank says is below zero stays', () => {
  const at = new Date('2026-12-12T12:00:00');
  const told = (amount: number): Told[] => [{ kind: 'balance', account: 'HDFC', at: '2026-12-01T09:00:00', amount }, { kind: 'out', account: 'HDFC', at: '2026-12-05T09:00:00', amount: 9000 }, { kind: 'balance', account: 'SBI', at: '2026-12-10T09:00:00', amount: 700 }];
  const lost = accountsNow(told(4000), [], at);
  assert.deepEqual([lost.inBank, lost.banks.map((b) => [b.account, b.amount]), lost.quiet], [undefined, [['SBI', 700]], ['HDFC']]);
  const overdrawn = accountsNow(told(-100), [], at);
  assert.deepEqual([overdrawn.inBank, overdrawn.quiet], [-9100 + 700, []]);
});

test('the sign can stand on either side of the currency, or be told in words', () => {
  const value = (line: string) => accountsNow(toldBy(sms('VM-HDFCBK-S', line)), [], new Date('2027-01-06T20:00:00')).inBank;
  for (const text of [
    'Available balance -Rs.500.00', 'Avl Bal: -₹500', 'Avl Bal Rs.-500.00', 'Bal: − ₹500', 'Bal –INR 500',
    'Balance (500.00)', 'Balance (Rs. 500.00)', 'AvlBal:INR (500)', 'Bal: ₹500 Dr.', 'Bal: Rs.500.00DR',
    'Dr balance: ₹500', 'Available balance is Dr. INR 500', 'Bal: INR 500 OD', 'Balance OD ₹500',
    'Balance overdrawn by ₹500', 'Your account is overdrawn by Rs. 500.', 'Balance -₹500 Dr', 'Avl INR −500', 'Avl Bal Rs.500.00 D.R.', 'Avl Bal ₹500.00/- DR',
    'Available Bal in A/c XX4321 as on 06-01-2027 is – Rs.500.00',
  ]) assert.equal(value(text), -500, text);
  for (const text of ['Bal: ₹500 Cr.', 'AvlBal: +Rs.500.00', 'Avl Bal ₹+500', 'Balance: Cr. INR 500', 'Avl Bal Rs. 500/-', '₹500 Dr. from your account. Avl Bal Rs.500 Cr']) {
    assert.equal(value(text), 500, text);
  }
});

test('unreadable signs invalidate earlier money until a later balance resolves them', () => {
  const now = new Date('2027-01-06T20:00:00');
  const good = (when: string) => toldBy(sms('VM-HDFCBK-S', 'Avl Bal ₹900', '2027-01-06T' + when));
  for (const text of ['Avl Bal -₹500 CR', 'Balance: ₹500 DR/CR', 'Bal +500 OD', 'Bal: --₹500', 'Balance ₹(500', 'Avl Bal ?₹500', 'Bal: ₹500 DR CR', 'Bal ₹500.005', 'Bal ₹500 CR/DR', 'Bal: ((500)', 'Balance -500+', 'Bal: ±₹500']) {
    const invalid = toldBy(sms('VM-HDFCBK-S', text));
    const saved = remember(good('17:00:00'), invalid);
    for (const told of [invalid, saved, remember(invalid, good('17:00:00'))]) assert.equal(accountsNow(told, [], now).inBank, undefined, text);
    assert.equal(accountsNow(remember(saved, good('19:50:00')), [], now).inBank, 900, text);
  }
});

test('contradictory balances in one instant are unknown in either order, even across imports', () => {
  const bank: Told = { kind: 'balance', at: '2026-12-26T13:00:00', account: 'Axis', amount: -500 };
  const other = { ...bank, amount: 500 };
  for (const rows of [[bank, other], [other, bank], [bank, { ...bank }, other]]) {
    for (const told of [rows, remember([], rows), remember(rows.slice(0, 1), rows.slice(1))]) {
      assert.deepEqual(accountsNow(told, [], now).quiet, ['Axis']);
      assert.equal(accountsNow(told, [], now).inBank, undefined);
    }
  }
});
