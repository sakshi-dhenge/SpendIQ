import assert from 'node:assert/strict';
import { test } from 'node:test';
import { upcoming } from '../../core/repeats.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import type { Payment } from '../../core/money.ts';
import type { Lang, Spend, Told } from '../../core/types.ts';
import { insightWords } from '../../i18n/insights.ts';
import type { Ledger } from '../now.ts';
import { insightsOf, RULES, type Insight } from './index.ts';

const NOW = new Date('2026-12-20T21:00:00');
let n = 0;
const pay = (at: string, merchant: string, amount: number, more: Partial<Spend> = {}): Payment =>
  ({ id: `p${++n}`, at: at.includes('T') ? at : `${at}T13:00:00`, merchant, amount, categoryId: 'other', source: 'sms', ...more });
const day = (d: number, month = 12) => `2026-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const many = (count: number, make: (i: number) => Payment) => Array.from({ length: count }, (_, i) => make(i));
const ledger = (spends: Payment[], more: Partial<Ledger> = {}): Ledger =>
  ({ categories: seedCategories, spends, skips: [], wishes: [], goal: { name: '', target: 0, startedOn: '2026-10-01', planDays: 0 }, profile: { ...seedProfile }, joinedOn: '2026-10-01', told: [], ...more });
const found = (l: Ledger, kind: string, now = NOW) => insightsOf(l, now).filter((x) => x.kind === kind);

/** Every insight the tests below bring up, so the words are checked on real facts. */
const spoken: Insight[] = [];
function speaks(l: Ledger, kind: string, facts: Insight['facts'], now = NOW): Insight {
  const all = found(l, kind, now);
  assert.equal(all.length, 1, `${kind} should speak once, and it said ${JSON.stringify(insightsOf(l, now))}`);
  for (const [k, v] of Object.entries(facts)) assert.equal(all[0].facts[k], v, `${kind} ${k}`);
  spoken.push(all[0]);
  return all[0];
}
const silent = (l: Ledger, kind: string, why: string, now = NOW) => assert.deepEqual(found(l, kind, now), [], why);
/** A whole month of small payments, so that month counts as known. */
const seen = (month: number) => many(28, (i) => pay(day(i + 1, month), 'Tea stall', 10, { categoryId: 'other' }));

test('double: the same shop and amount within minutes, with two references', () => {
  const two = (gap: string, more: Partial<Spend> = {}, name = 'DMart') => [pay(`${day(13)}T11:45:00`, name, 640, { ref: '1' }), pay(`${day(13)}T${gap}:00`, name, 640, { ref: '2', ...more })];
  const x = speaks(ledger(two('11:48')), 'double', { place: 'DMart', amount: 640, minutes: 3, on: '2026-12-13' });
  assert.equal(x.proof.length, 2);
  silent(ledger(two('12:20')), 'double', 'half an hour apart is two purchases');
  silent(ledger(two('11:48', { amount: 0, refunded: { amount: 640, ids: [] } })), 'double', 'one came back already');
  silent(ledger(two('11:48', { ref: '1' })), 'double', 'one reference is one payment, told twice');
  silent(ledger([`T12:00:00`, `T12:00:00`].map((t, i) => pay(day(13) + t, 'DMart', 640, { ref: `${i}` }))), 'double', 'no time was given');
  silent(ledger(two('11:48', {}, 'Ravi Sharma')), 'double', 'a friend can be paid twice');
});

const balance = (amount: number, at = '2026-12-20T09:00:00'): Told => ({ kind: 'balance', account: 'HDFC', at, amount });
const bill = (amount: number, due: string, least = 500): Told => ({ kind: 'bill', account: 'HDFC 82', at: '2026-12-08T09:00:00', amount, due, least });

test('short: a card bill and a renewal need more than the bank has', () => {
  const music = pay(day(23, 11), 'Spotify', 119, { repeats: true, account: 'HDFC' });
  const x = speaks(ledger([music], { told: [balance(6600), bill(8881, day(24))] }), 'short', { need: 2400, leaves: 9000, has: 6600, bank: 'HDFC', by: day(24) });
  assert.deepEqual([x.about, x.proof], ['HDFC', [music.id]]);
  silent(ledger([music], { told: [balance(9000), bill(8881, day(24))] }), 'short', 'exactly enough');
  silent(ledger([music], { told: [balance(6600), bill(8881, day(29))] }), 'short', 'a salary may come first');
  silent(ledger([music], { told: [balance(6600, '2026-12-01T09:00:00'), bill(8881, day(24))] }), 'short', 'an old balance proves nothing');
  const paid = (payday: number, told: Told[] = []) => ledger([music], { payday, told: [balance(6600), bill(8881, day(24)), ...told] });
  silent(paid(22), 'short', 'their pay comes on the 22nd, two days before');
  for (const l of [paid(24), paid(1), paid(22, [{ ...balance(100), account: 'Axis' }])]) assert.equal(found(l, 'short').length, 1, 'pay that same day, long after, or into either of two banks can’t be counted on');
});

test('part paid: only the minimum went to the card', () => {
  const paid = (amount: number): Told => ({ kind: 'paid', account: 'HDFC 82', at: '2026-12-15T09:00:00', amount });
  speaks(ledger([], { told: [bill(6320, day(24), 320), paid(320)] }), 'part_paid', { left: 6000, card: 'HDFC 82', due: day(24), late: 0, interest: 250 });
  silent(ledger([], { told: [bill(6320, day(24), 320), paid(6320)] }), 'part_paid', 'all of it is paid');
  silent(ledger([], { told: [bill(6320, day(24), 320)] }), 'part_paid', 'nothing is paid yet, and there is time');
});

test('fees: what a bank takes for itself, and never a school’s fee', () => {
  speaks(ledger([pay(day(12), 'Late Payment Fee', 500, { account: 'HDFC 82' }), pay(day(14), 'SMS ALERT CHG', 18)]), 'fees', { all: 518, count: 2, most: 500, name: 'Late Payment Fee' });
  for (const name of ['College Fee', 'Gym joining fee', 'Interest Cafe', 'Chargers Point', 'ATM cash']) silent(ledger([pay(day(12), name, 500)]), 'fees', name);
  silent(ledger([pay(day(12, 11), 'Late Payment Fee', 500)]), 'fees', 'more than a month ago');
});

test('twice: two plans for the same job, unless they chose to keep one', () => {
  const both = [pay(day(9), 'Spotify', 119, { repeats: true }), pay(day(11), 'JioSaavn', 99, { repeats: true })];
  const x = speaks(ledger(both), 'twice', { job: 'music', count: 2, all: 218, least: 'JioSaavn', saves: 99 });
  assert.deepEqual([x.id, x.saves], ['twice:music', 99]);
  silent(ledger([both[0], pay(day(11), 'Netflix', 199, { repeats: true })]), 'twice', 'music and films are two things');
  const kept = upcoming(both, NOW).find((u) => u.merchant === 'JioSaavn')!;
  silent(ledger(both, { choices: { [kept.key]: { kept: day(11).replace('2026-12', '2027-01') } } }), 'twice', 'they decided');
});

test('price up: a plan’s new price against the charge before it', () => {
  const plan = (was: number, now: number) => [pay(day(9, 10), 'Netflix', was, { repeats: true }), pay(day(9, 11), 'Netflix', was, { repeats: true }), pay(day(9), 'Netflix', now, { repeats: true })];
  speaks(ledger(plan(499, 649)), 'price_up', { name: 'Netflix', was: 499, now: 649, more: 150, year: 1800 });
  silent(ledger(plan(649, 649)), 'price_up', 'the same price');
  silent(ledger(plan(649, 651)), 'price_up', 'a dollar price moves by a rupee or two');
  silent(ledger(plan(499, 649).map((s) => ({ ...s, merchant: 'BESCOM', purpose: 'bills' as const }))), 'price_up', 'a power bill is not a price');
});

const order = (d: number, month = 12) => pay(day(d, month), d % 2 ? 'Swiggy' : 'Zomato', 300, { categoryId: 'food' });
test('orders: eight or more, and what two fewer keep', () => {
  const x = speaks(ledger(many(8, (i) => order(i * 2 + 1))), 'orders', { count: 8, all: 2400, each: 300, saves: 600 });
  assert.equal(x.saves, 600);
  silent(ledger(many(7, (i) => order(i * 2 + 1))), 'orders', 'seven is not many');
  silent(ledger(many(9, (i) => order(i + 11)), { joinedOn: '2026-12-10' }), 'orders', 'the start of the month is missing');
  silent(ledger([...seen(11), ...many(9, (i) => order(i + 1, 11)), ...many(8, (i) => order(i + 1))]), 'orders', 'they already order less than last month');
});

test('baskets: small deliveries, and never one large order', () => {
  const small = (count: number) => many(count, (i) => pay(day(i * 2 + 1), i % 2 ? 'Zepto' : 'Blinkit', 250, { categoryId: 'groceries' }));
  const x = speaks(ledger(small(6)), 'baskets', { count: 6, all: 1500, each: 250 });
  assert.equal(x.saves, undefined, 'no payment says what the fees were');
  silent(ledger([...small(5), pay(day(18), 'Blinkit', 1500, { categoryId: 'groceries' })]), 'baskets', 'five small ones and a large one');
});

test('cabs: only for someone who takes the metro too', () => {
  const cab = many(5, (i) => pay(day(i + 1), 'Uber', 220, { categoryId: 'travel' }));
  const metro = (count: number) => many(count, (i) => pay(day(i + 8), 'Metro', 60, { categoryId: 'travel' }));
  speaks(ledger([...cab, ...metro(4)]), 'cabs', { count: 5, all: 1100, each: 220, fare: 60, keeps: 320 });
  silent(ledger([...cab, ...metro(1)]), 'cabs', 'one metro ride says nothing');
  silent(ledger([...cab.map((s) => ({ ...s, amount: 90 })), ...metro(4)]), 'cabs', 'a cheap ride');
});

test('one big payment: the rest of the budget was fine', () => {
  const shop = (big: number, rest: number) => ledger([pay(day(4), 'Croma', big, { categoryId: 'shopping' }), pay(day(6), 'Myntra', rest, { categoryId: 'shopping' }), pay(day(9), 'AJIO', rest, { categoryId: 'shopping' })]);
  speaks(shop(4999, 800), 'big_one', { place: 'Croma', amount: 4999, without: 2400, budget: 'shopping' });
  silent(shop(2300, 800), 'big_one', 'within the budget');
  silent(shop(2500, 2300), 'big_one', 'it would be over without it too');
});

test('month: each budget against the last two by this day, never a part against a whole', () => {
  const food = (month: number, amount: number, d = 10) => pay(day(d, month), 'Dosa Corner', amount, { categoryId: 'food' });
  const past = [...seen(10), ...seen(11), food(10, 4000), food(11, 4400)];
  speaks(ledger([...past, food(12, 3000)]), 'month', { way: 'less', by: 1200, spent: 3000, usual: 4200 });
  speaks(ledger([...past, food(12, 5700)]), 'month', { way: 'more', by: 1500, spent: 5700, usual: 4200 });
  silent(ledger([...seen(10), ...seen(11), food(10, 4000, 28), food(11, 4400, 28), food(12, 3000)]), 'month', 'what they spent on the 28th has not come round yet');
  silent(ledger([...past.filter((s) => !s.at.startsWith('2026-10')), food(12, 3000)]), 'month', 'one month is no habit');
  silent(ledger([...past, food(12, 3700)]), 'month', '₹500 less, and only an eighth');
  silent(ledger([...past, food(12, 3000)], { told: [{ kind: 'foreign', account: 'Axis card 4471', at: `${day(6)}T13:00:00`, amount: 40 }] }), 'month', 'a card was used in another currency, and nobody has priced that yet');
  const unknown = pay(day(11), 'q48120331', 400, { needsReview: true });
  silent(ledger([...past, food(12, 3000), unknown]), 'month', '₹1,200 less, and ₹400 that nobody has sorted could be a third of it');
  assert.equal(found(ledger([...past, food(12, 3000), { ...unknown, amount: 300 }]), 'month').length, 1);
  assert.equal(found(ledger([...past, food(12, 3000), pay(day(9), 'Music plan', 400, { repeats: true })]), 'month').length, 1, 'a monthly charge is no food');
  const roomy = seedCategories.map((c) => ({ ...c, limit: 20000 }));
  silent(ledger([...past, food(12, 5700)], { categories: roomy }), 'month', 'more, and it fits the month');
});

const goal = { name: 'Goa trip', target: 9000, startedOn: '2026-12-10', planDays: 90 };
test('free: what has no job this month, and how much sooner it brings the goal', () => {
  // The budgets keep 17,500, and the goal has 1,000 of its own already.
  const l = (bank: number, more: Partial<Ledger> = {}) => ledger([], { goal, told: [balance(bank)], ...more });
  speaks(l(20500), 'free', { amount: 2000, goal: 'Goa trip', days: 20, all: 0 });
  // A month of the plan is 3,000, and the button on the sheet offers the same.
  speaks(l(30000), 'free', { amount: 3000, goal: 'Goa trip', days: 30, all: 0 });
  silent(l(18900), 'free', 'too little to bring up');
  silent(l(20500, { profile: { ...seedProfile, rent: 12000 } }), 'free', 'the rent has not left yet');
  const rent = [9, 10, 11].map((m) => pay(day(1, m), 'Kamala Devi', 5000));
  const late = new Date('2026-12-28T10:00:00');
  silent(l(20500, { spends: [...rent, pay(day(1), 'Kamala Devi', 5000)], told: [balance(20500, '2026-12-28T09:00:00')] }), 'free', 'it is needed on the 1st', late);
});

test('ahead: skips bring the goal sooner', () => {
  const skip = (amount: number) => ({ id: 's', at: '2026-12-15T10:00:00', item: 'Dinner', amount, categoryId: 'food' });
  speaks(ledger([], { goal, skips: [skip(900)] }), 'ahead', { days: 9, extra: 900, by: '2027-03-01' });
  silent(ledger([], { goal, skips: [skip(200)] }), 'ahead', 'two days are not news');
});

test('refund: for a week after it came', () => {
  const back = (at: string) => ledger([pay(day(10), 'Myntra', 1299, { categoryId: 'shopping', refunded: { amount: 600, ids: [`${+new Date(at)}-600`] } })]);
  speaks(back(`${day(18)}T10:00:00`), 'refund', { amount: 600, place: 'Myntra', budget: 'shopping' });
  silent(back(`${day(11)}T10:00:00`), 'refund', 'old news');
  // The rest of a large booking can take its budget over, and that must not hide what came back.
  const trip = { ...pay(day(16), 'MakeMyTrip', 9000, { categoryId: 'travel' }), refunded: { amount: 2000, ids: [`${Date.parse(`${day(18)}T10:00:00`)}-2000`] } };
  const both = insightsOf(ledger([trip, ...many(3, (i) => pay(day(i + 2), 'Metro', 60, { categoryId: 'travel' }))]), NOW).map((x) => x.kind);
  assert.deepEqual(both.filter((k) => k === 'big_one' || k === 'refund'), ['big_one', 'refund']);
});

const sample: Ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, demo: true };
test('the sample month: what cannot wait first, then what saves most, and nothing they silenced', () => {
  const now = new Date(DEMO_NOW);
  assert.deepEqual(insightsOf(sample, now).map((x) => x.id), ['orders', 'free', 'cabs', 'ahead']);
  assert.deepEqual(insightsOf({ ...sample, quiet: ['goal', 'food'] }, now).map((x) => x.id), ['cabs']);
  assert.deepEqual(insightsOf({ ...sample, quiet: ['orders', 'free'] }, now).map((x) => x.id), ['cabs', 'ahead']);
  const more = ledger([...many(9, (i) => order(i + 1)), pay(day(9), 'Spotify', 119, { repeats: true }), pay(day(11), 'JioSaavn', 99, { repeats: true })], { told: [balance(100), bill(5000, day(22))] });
  assert.deepEqual(insightsOf(more, NOW).map((x) => x.id), ['short:HDFC', 'orders', 'twice:music']);
});

test('looking at a shop often and paying there seldom is counted, and only the last seven days', () => {
  const swiggy = (d: number) => ({ pkg: 'in.swiggy.android', at: Date.parse(`${day(d)}T20:00:00`) });
  const look = (days: number[], orders: number[]) => insightsOf(ledger(orders.map((d) => pay(day(d), 'Swiggy', 300)), { visits: days.map(swiggy) }), NOW).filter((x) => x.kind === 'visits');
  const [x] = look([15, 16, 17, 18, 19], [16, 18]);
  assert.deepEqual([x.facts, insightWords(x, 'en-IN').title], [{ app: 'Swiggy', opened: 5, paid: 2 }, 'Opened Swiggy 5 times, paid twice']);
  spoken.push(x);
  assert.equal(insightWords(look([15, 16, 17, 18], [])[0], 'en-IN').title, 'Opened Swiggy 4 times, paid nothing');
  assert.deepEqual([look([15, 16, 17, 18], [15, 16, 17]), look([1, 2, 3, 4, 19], []), look([18, 19], [])], [[], [], []]);
});

test('two rules that saw the same payments speak once', () => {
  const months = [...seen(10), ...seen(11), ...many(6, (i) => order(i + 1, 10)), ...many(6, (i) => order(i + 1, 11))];
  const all = insightsOf(ledger([...months, ...many(19, (i) => order(i + 1))]), NOW).filter((x) => x.about === 'food');
  assert.deepEqual(all.map((x) => x.kind), ['orders']);
});

test('a new person hears nothing, and neither does an empty month', () => {
  assert.deepEqual(insightsOf(ledger([]), NOW), []);
  assert.deepEqual(insightsOf(ledger(many(5, (i) => order(i + 16)), { joinedOn: day(16) }), NOW), []);
});

test('every rule has words in every language, with nothing missing, no English left in, and no amount for a day', () => {
  spoken.push(...insightsOf(sample, new Date(DEMO_NOW)));
  assert.deepEqual([...new Set(spoken.map((x) => x.kind))].sort(), RULES.map((r) => r.kind).sort());
  // Names stay as the bank wrote them.
  const names = (x: Insight) => Object.values(x.facts).filter((v): v is string => typeof v === 'string').flatMap((v) => v.split(', ')).sort((a, b) => b.length - a.length);
  for (const x of spoken) for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) {
    const { title, note, action } = insightWords(x, lang);
    const all = [title, note, action ?? ''].join(' ');
    assert.doesNotMatch(all, /undefined|NaN|null|-₹|\+₹|₹-|—/, all);
    assert.doesNotMatch(all, /₹[^.।]*\b(?:(?:a|per|each) (?:day|week))\b|रोज़|दररोज/, all);
    assert.ok([...title].length <= 40 && note.length <= 130, `${title.length}, ${note.length}: ${all}`);
    if (lang !== 'en-IN') assert.doesNotMatch(names(x).reduce((t, name) => t.replaceAll(name, ''), all).replace(/\bAI\b/g, ''), /[A-Za-z]/, all);
  }
});
