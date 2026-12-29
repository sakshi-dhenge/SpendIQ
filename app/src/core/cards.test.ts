import { toldBy } from './toldBy.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { remember } from './accounts.ts';
import { cardFor, cardIdOf, cardOf, CARDS, cardsRest, cardWay, givesBack, platformFees, type Wallet } from './cards.ts';
import { placeOf } from './merchants.ts';
import { DEMO_NOW, seedSpends, seedTold } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import type { Spend, Told } from './types.ts';

const NOW = new Date(DEMO_NOW);
const l: Wallet = { told: seedTold, spends: [...earlierSpends, ...seedSpends] };
const paid = (merchant: string, amount: number, account: string, day = 20): Spend => ({ id: `${merchant}${day}${amount}${account}`, at: `2026-12-${day}T12:00:00`, merchant, amount, categoryId: 'food', source: 'sms', account });
const SBI = 'SBI Card 82';

test('every shop in the table is one we recognise, and every fact has its source', () => {
  for (const k of CARDS) {
    assert.match(k.source, /^https:/);
    for (const name of k.rates.flatMap((r) => r.places ?? [])) assert.equal(placeOf(name)?.name, name);
  }
});

test('biryani by app: the cashback card, what it brings, and no digits for the model', () => {
  const pick = cardFor(l, NOW, { place: 'Swiggy', amount: 500 })!;
  assert.deepEqual([pick.name, pick.digits, pick.percent, pick.back, pick.cap], ['SBI Cashback', '82', 5, 25, 2000]);
  assert.match(pick.line, /5% on online orders, about ₹25 on ₹500, at most ₹2,000 a month\. From sbicard\.com, checked on 2026-12-29/);
  assert.doesNotMatch(pick.line, /\b82\b/);
  assert.equal(cardFor(l, NOW, { kind: 'food_app', amount: 500 })?.back, 25);
  assert.equal(cardFor(l, NOW, { kind: 'fuel', amount: 500 }), undefined);
  assert.equal(cardFor({ ...l, told: seedTold.filter((t) => t.kind !== 'name') }, NOW, { place: 'Swiggy', amount: 500 }), undefined);
});

test('what they picked wins, and the better of two cards is named', () => {
  const two = { ...l, cards: { 'HDFC 34': 'hdfc_swiggy' } };
  assert.deepEqual([cardFor(two, NOW, { place: 'Swiggy', amount: 500 })?.name, cardFor(two, NOW, { place: 'Zomato', amount: 500 })?.name], ['Swiggy HDFC', 'SBI Cashback']);
  // Below the smallest order it counts for, the other one gives more.
  assert.equal(cardFor(two, NOW, { place: 'Swiggy', amount: 200 })?.name, 'SBI Cashback');
  assert.equal(cardIdOf({ ...l, cards: { [SBI]: 'other' } }, SBI), 'other');
  assert.equal(cardFor({ ...l, cards: { [SBI]: 'other' } }, NOW, { place: 'Swiggy', amount: 500 }), undefined);
});

test('the month’s most is never promised twice', () => {
  const near = { ...l, spends: [...l.spends, paid('Amazon', 39_000, SBI, 10)] };
  const pick = cardFor({ ...near, told: [...seedTold.filter((t) => t.kind !== 'balance'), { kind: 'balance', account: 'IDFC First', at: '2026-12-25T16:05:00', amount: 200_000 }] }, NOW, { place: 'Swiggy', amount: 5000 })!;
  // 39,000 + 1,740 + 400 came to 2,057 already.
  assert.equal(pick, undefined);
});

test('no card is named while a bill is late or part paid, or when the bank is short', () => {
  const paidSome: Told = { kind: 'paid', account: SBI, at: '2026-12-22T10:00:00', amount: 2000 };
  assert.equal(cardsRest(l, NOW), undefined);
  assert.equal(cardsRest({ ...l, told: [...seedTold, paidSome] }, NOW), 'part_paid');
  assert.equal(cardsRest(l, new Date('2027-01-07T10:00:00')), 'overdue');
  assert.equal(cardsRest(l, NOW, 30_000), 'bank');
  for (const x of [{ ...l, told: [...seedTold, paidSome] }]) assert.deepEqual([cardFor(x, NOW, { place: 'Swiggy', amount: 500 }), cardWay(x, NOW)], [undefined, undefined]);
});

test('the sample month: 6,251 went another way, and 5% of it is about 310', () => {
  const way = cardWay(l, NOW)!;
  assert.deepEqual([way.account, way.missed, way.saves, way.at.getMonth()], [SBI, 6251, 310, 11]);
  // With another good card for those shops, there is less to gain.
  assert.ok((cardWay({ ...l, cards: { 'HDFC 34': 'hdfc_millennia' }, spends: l.spends.map((s) => (s.merchant === 'Myntra' ? { ...s, account: 'HDFC 34' } : s)) }, NOW)?.missed ?? 0) < 6251);
  // A payment nobody told the account of is not claimed.
  assert.equal(cardWay({ ...l, spends: l.spends.map(({ account: _, ...s }) => (s.source === 'upi_lite' ? { ...s, source: 'sms' as const } : s)) }, NOW), undefined);
});

test('one big month isn’t promised every month', () => {
  const big = { ...l, spends: [...l.spends, paid('Amazon', 20_000, 'IDFC First', 21)], told: seedTold.map((t) => (t.kind === 'balance' ? { ...t, amount: 90_000 } : t)) };
  const way = cardWay(big, NOW)!;
  assert.deepEqual([way.at.getMonth(), way.saves], [10, 350]);
});

test('rates and the platform fee go quiet 90 days after they were checked', () => {
  const old = new Date('2027-04-15T12:00:00');
  assert.equal(cardOf(l, SBI, old), undefined);
  const orders = l.spends.filter((s) => s.at >= '2026-12' && ['Swiggy', 'Zomato'].includes(s.merchant));
  assert.deepEqual([orders.length, platformFees(orders, NOW), platformFees(orders, old), platformFees([], NOW)], [10, 176, undefined, undefined]);
});

test('its own page tells what it gives where they shop', () => {
  const [online, shops] = givesBack(cardOf(l, SBI, NOW)!, l.spends, NOW);
  assert.deepEqual([online.rate.percent, online.places.includes('Swiggy'), shops.rate.percent, shops.places.includes('DMart')], [5, true, 1, true]);
});

test('a bank’s message says which card it is, and an advert or a shop’s name doesn’t', () => {
  const named = (from: string, text: string) => toldBy({ id: '1', from, text, at: Date.parse('2026-12-20T12:00:00') } as Parameters<typeof toldBy>[0]).find((t) => t.kind === 'name');
  const said = named('VM-ICICIT-S', 'INR 500.00 spent using Amazon Pay ICICI Bank Credit Card XX9005 on 20-Dec-26 on ZOMATO. Avl Limit: INR 91,540.00.');
  assert.deepEqual([said?.account, said?.card], ['ICICI 05', 'icici_amazon']);
  assert.equal(named('VM-HDFCBK-S', 'Rs.500 spent on HDFC Bank Credit Card XX3378 at SWIGGY on 2026-12-20. Avl limit Rs 40,000'), undefined);
  assert.equal(named('VM-HDFCBK-P', 'Apply now for the HDFC Bank Millennia Credit Card. Credit limit up to Rs 5,00,000'), undefined);
  // It stays when a later message doesn't repeat it.
  const later: Told = { kind: 'limit', account: 'ICICI 05', at: '2026-12-24T10:00:00', amount: 80_000 };
  assert.equal(remember(remember([], [said!]), [later]).filter((t) => t.kind === 'name').length, 1);
});
