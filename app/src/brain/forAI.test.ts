import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Category, Goal, Spend } from '../core/types.ts';
import { ASKS, BUDGET_STATES, BUDGETS, DAYS, fillIn, HABITS, HOURS, LANGS, MONTH_PARTS, OFTEN, PLACE_KINDS, plainSentence, SHARES, sheetFor, WAY_KINDS } from './forAI.ts';
import type { Insight } from './insights/types.ts';

const NOW = new Date('2026-12-26T21:30:00');
const categories: Category[] = [
  { id: 'food', name: 'Food', icon: 'food', limit: 6130, goal: { kind: 'limit' } },
  { id: 'shopping', name: 'Shopping', icon: 'shopping', limit: 4270, goal: { kind: 'limit' } },
  { id: 'cat-9', name: 'Gifts for Meenakshi', icon: 'other', limit: 1910, goal: { kind: 'limit' } },
];
const goal: Goal = { name: 'Ladakh ride with Farhan', target: 48_300, startedOn: '2026-11-03', planDays: 120 };
const pay = (day: number, time: string, merchant: string, categoryId: string, amount: number, more: Partial<Spend> = {}): Spend =>
  ({ id: `p-${day}-${time}-${amount}`, at: `2026-12-${String(day).padStart(2, '0')}T${time}:00`, merchant, categoryId, amount, source: 'sms', ...more });
/** Every kind of thing that must stay behind: brands, an odd local name, a person, a UPI id, references, accounts, items. */
const spends: Spend[] = [
  pay(3, '22:41', 'Swiggy', 'food', 437, { ref: '635301284417', account: 'HDFC 4471', item: 'Butter chicken' }),
  pay(9, '23:12', 'Swiggy', 'food', 683, { ref: '635402917730', card: true }),
  pay(12, '22:07', 'Swiggy', 'food', 529),
  pay(19, '21:58', 'Swiggy', 'food', 391),
  pay(6, '13:26', 'Hillview Dal Bati Restaurant', 'food', 1263),
  pay(13, '16:44', 'Myntra', 'shopping', 2849, { item: 'Kurta for Diwali' }),
  pay(20, '11:09', 'quietlane.tailors@okhdfcbank', 'cat-9', 973, { place: { name: 'Quietlane Tailors', kind: 'local', by: 'ai' } }),
  pay(14, '09:17', 'Meenakshi Iyer', 'other', 5219, { ref: '635620493318' }),
  pay(8, '08:00', 'Netflix', 'other', 649, { repeats: true }),
  pay(21, '10:00', 'ATM cash', 'other', 3800),
];
const insights: Insight[] = [
  { id: 'late-swiggy', kind: 'orders', about: 'Swiggy', facts: { times: 4, after: '22:00', paid: 2040 }, saves: 1187, proof: ['Swiggy, 9 Dec, ₹683 at 11:12 pm'], on: '2026-12-26', go: '/shops/swiggy' },
  { id: 'netflix-idle', kind: 'twice', about: 'netflix:649', facts: { names: 'Netflix, JioHotstar' }, saves: 649, proof: ['Netflix ₹649 on 8 Dec'] },
  { id: 'gifts-over', kind: 'a kind nobody listed 4471', about: 'cat-9', facts: {}, proof: [] },
  { id: 'card-part', kind: 'part_paid', about: 'Amazon Pay ICICI 4471', facts: { card: 'Amazon Pay ICICI 4471', left: 2310 }, proof: [] },
  { id: 'spare', kind: 'free', about: 'goal', facts: { goal: 'Ladakh ride with Farhan', amount: 3170 }, proof: [] },
];
const month = { categories, spends, goal, profile: { lang: 'en-IN' as const } };
const made = () => sheetFor(month, insights, [{ id: 'late_orders' }], NOW, 'save')!;

const WORDS = new Set<string>([...LANGS, ...ASKS, ...MONTH_PARTS, ...BUDGET_STATES, ...OFTEN, ...DAYS, ...HOURS, ...HABITS, ...WAY_KINDS]);
const TAGS = new RegExp(`^(?:goal|amount_(?:[1-9]|1[0-8])|way_[1-6]|(?:${PLACE_KINDS.join('|')})_[1-9]|(?:${BUDGETS.join('|')})_budget)$`);
function leaves(value: unknown): (string | number | boolean)[] {
  if (Array.isArray(value)) return value.flatMap(leaves);
  return value && typeof value === 'object' ? Object.values(value).flatMap(leaves) : [value as string];
}

test('a sheet is made only of its own fixed words, tags and rough shares', () => {
  const { sheet } = made();
  for (const leaf of leaves(sheet)) {
    if (typeof leaf === 'string') assert.ok(WORDS.has(leaf) || TAGS.test(leaf), leaf);
    else if (typeof leaf === 'number') assert.ok(leaf === 1 || (SHARES as readonly number[]).includes(leaf), String(leaf));
  }
  // An account gets no tag, and the goal is only the word for it.
  assert.deepEqual(sheet.ways.map((w) => [w.kind, w.about]), [['orders', 'food_app_1'], ['twice', 'subscription_1'], ['other', 'other_budget'], ['part_paid', undefined], ['free', 'goal']]);
  assert.deepEqual(sheet.places[0], { tag: 'online_1', paid: 'once', days: 'weekends', hours: 'afternoon', spent: { tag: 'amount_4', share: 25 } });
  assert.deepEqual(sheet.places.find((p) => p.tag === 'food_app_1'), { tag: 'food_app_1', paid: 'a_few_times', days: 'any_day', hours: 'late_night', spent: { tag: 'amount_5', share: 15 } });
});

test('no name, reference, account, item, date or exact amount from the ledger is in the sheet', () => {
  const sent = JSON.stringify(made().sheet).toLowerCase();
  const secrets = [
    ...spends.flatMap((s) => [s.merchant, s.ref, s.account, s.item, s.place?.name, s.at, s.at.slice(0, 10), s.at.slice(11, 16), String(s.amount), s.id]),
    ...categories.flatMap((c) => [String(c.limit), ...(c.id === 'cat-9' ? [c.id, c.name] : [])]),
    ...insights.flatMap((i) => [i.id, i.on, i.go, ...i.proof, ...Object.values(i.facts).map(String), String(i.saves), i.kind.includes(' ') ? i.kind : undefined]),
    goal.name, String(goal.target), goal.startedOn, 'december', '2026', 'hdfc', '4471',
  ].filter((s): s is string => !!s && s.length > 2);
  assert.ok(secrets.length > 60);
  for (const secret of secrets) {
    for (const part of [secret, ...secret.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !WORDS.has(w.toLowerCase()) && !/^(food|shopping|other|orders|twice|kind|part|paid|free|goal)$/i.test(w))]) {
      assert.ok(!sent.includes(part.toLowerCase()), `${part} is in the sheet`);
    }
  }
  // Someone paid and cash taken out are not even counted as places.
  assert.equal(made().sheet.places.length, 4);
});

test('the same month at three times the money makes the same sheet', () => {
  const tripled = {
    ...month,
    categories: categories.map((c) => ({ ...c, limit: c.limit * 3 })),
    spends: spends.map((s) => ({ ...s, amount: s.amount * 3 })),
  };
  const big = sheetFor(tripled, insights.map((i) => ({ ...i, saves: i.saves && i.saves * 3 })), [{ id: 'late_orders' }], NOW, 'save')!;
  assert.deepEqual(big.sheet, made().sheet);
  assert.notDeepEqual(big.key.amounts, made().key.amounts);
  assert.equal(sheetFor(month, [], [], NOW), undefined);
});

test('the phone fills in real names and rupees, and adds up the total itself', () => {
  const { key } = made();
  const advice = fillIn({
    ways: [
      { way: 'way_1', say: 'Late orders on {food_app_1} came to {amount_5}. Ordering before dinner keeps {amount_8}.' },
      { way: 'way_2', say: '{subscription_1} has gone unused. Stopping it keeps {amount_9}.' },
    ],
    plan: 'Start with {food_app_1}, then {subscription_1}. Together they keep {total} this month.',
  }, key);
  assert.deepEqual(advice, {
    ways: [
      { id: 'late-swiggy', say: 'Late orders on Swiggy came to ₹2,040. Ordering before dinner keeps ₹1,187.' },
      { id: 'netflix-idle', say: 'Netflix has gone unused. Stopping it keeps ₹649.' },
    ],
    plan: 'Start with Swiggy, then Netflix. Together they keep ₹1,836 this month.',
  });
});

test('a sentence with a number, a made-up shop or somebody else’s tag is refused', () => {
  const { key } = made();
  const one = (say: string, way = 'way_1') => fillIn({ ways: [{ way, say }], plan: '' }, key);
  assert.ok(one('Fewer late orders on {food_app_1} keeps {amount_8}.'));
  for (const say of [
    'Fewer late orders keeps ₹1,200.', 'Fewer late orders keeps 1200.', 'You ordered 4 times.', 'तुमने ४ बार मंगाया।',
    'That keeps about five hundred rupees.', 'Isse paanch sau bachenge.', 'Order from Zomato instead of {food_app_1}.',
    'Try Burger King on weekdays.', 'Stopping it keeps {amount_9}.', 'Shop less at {online_1}.', 'Keeps {amount_99}.',
    'Read more at https://example.invalid', 'Keeps {amount_8', 'Line one.\nLine two.', '', 'x'.repeat(241),
  ]) assert.equal(one(say), undefined, say);
  assert.equal(one('Stopping it keeps {amount_9}.', 'way_2')?.ways[0].say, 'Stopping it keeps ₹649.');
  assert.equal(one('Worth a look.', 'way_9'), undefined);
  assert.equal(one('Put what is spare towards {goal}.', 'way_5')?.ways[0].say, 'Put what is spare towards Ladakh ride with Farhan.');
  assert.equal(one('Top up {goal}.', 'way_4'), undefined);
  // One bad sentence loses only itself, and a plan that counts nothing is dropped.
  const mixed = fillIn({ ways: [{ way: 'way_1', say: 'Keeps 900.' }, { way: 'way_3', say: 'The {other_budget} has {amount_3} left.' }], plan: 'Together {total}.' }, key);
  assert.deepEqual(mixed, { ways: [{ id: 'gifts-over', say: 'The Gifts for Meenakshi budget has ₹937 left.' }] });
  for (const bad of [null, 'text', { ways: 'way_1' }, { ways: [], plan: '' }, { ways: [{ way: 'way_1', say: 'Fine.' }], plan: '', extra: 1 }]) assert.equal(fillIn(bad, key), undefined);
  assert.ok(plainSentence('थोड़ा कम मंगाओ, तो {amount_8} बचेंगे।', ['amount_8']));
});
