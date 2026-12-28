import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from './ask.ts';
import { DEMO_NOW, seedCategories as categories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import { earlierSpends } from './seedEarlier.ts';
import { draw, drawAll, edited, leading, REST, type By, type Drawn, type Money } from './screen.ts';
import type { Spend } from './types.ts';

const NOW = new Date(DEMO_NOW);
const ledger = { categories, spends: [...earlierSpends, ...seedSpends], goal: seedGoal, skips: seedSkips };
const food: Money = { period: 'this_month', budget: 'food' };
const all: Money = { period: 'this_month' };
type Of<K extends Drawn['as']> = Extract<Drawn, { as: K }>;
const split = (of: Money, by: By, l = ledger) => draw({ as: 'split', of, by }, l, NOW) as Of<'split'>;
const beside = (of: Money, than: 'last_month' | Money, l = ledger, now = NOW) => draw({ as: 'versus', of, than }, l, now) as Of<'versus'>;
const versus = (of: Money, l = ledger, now = NOW) => { const d = beside(of, 'last_month', l, now); return d && { ...d, now: d.slices[0].amount, before: d.slices[1].amount }; };
const list = (of: Money) => draw({ as: 'list', of, order: 'largest' }, ledger, NOW) as Of<'list'>;
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);
const paid = (ids: string[], l = ledger) => sum(ids.map((id) => l.spends.find((s) => s.id === id)!.amount));

test('food is ₹830 more than by the same day in November, and eating out is why', () => {
  const d = versus(food);
  assert.deepEqual([d.now, d.before, d.till, d.whole, leading(d)], [5160, 4330, 26, true, 830]);
  assert.deepEqual(d.movers.map((m) => [m.kind, m.name, m.now - m.before, m.nowCount, m.beforeCount]), [['eating_out', '', 879, 10, 3], ['food_app', '', -49, 10, 8]]);
});

test('one place is named when it alone explains the change, even one that is gone this month', () => {
  const d = versus({ period: 'this_month', budget: 'shopping' });
  assert.deepEqual([d.now, d.before], [2350, 5349]);
  assert.deepEqual([d.movers[0].name, d.movers[0].now, d.movers[0].before, d.movers[0].nowCount], ['Croma', 0, 3499, 0]);
});

test('parts and movers always add up, and opening one shows exactly its payments', () => {
  const views: Money[] = [all, food, { period: 'last_month' }, { period: 'this_week' }, { ...all, names: ['Swiggy', 'Metro'] }, { ...food, without: ['Swiggy'] }, { ...all, without: ['groceries'], above: 200 }, { ...all, span: { from: '2026-11-01', to: '2026-11-30' } }];
  for (const of of views) {
    const amount = (draw({ as: 'total', of }, ledger, NOW) as Of<'total'>).amount;
    assert.equal(list(of).amount, amount);
    assert.equal(paid(list(of).ids), amount);
    for (const by of ['budget', 'place', 'day', 'weekday', 'hour'] as const) {
      const d = split(of, by);
      assert.ok(d.parts.length <= 6 && d.parts.length > 0, by);
      assert.deepEqual([d.amount, sum(d.parts.map((p) => p.amount)), sum(d.parts.map((p) => p.count))], [amount, amount, d.count]);
      for (const p of d.parts) assert.deepEqual([paid(p.ids), p.ids.length], [p.amount, p.count]);
    }
    const v = versus(of);
    if (!v) { assert.equal(of.period, 'this_week'); continue; }
    assert.ok(v.whole && v.movers.length <= 6);
    assert.deepEqual([sum(v.movers.map((m) => m.now)), sum(v.movers.map((m) => m.before))], [v.now, v.before]);
    for (const m of v.movers) assert.deepEqual([paid(m.ids.slice(0, m.nowCount)), paid(m.ids.slice(m.nowCount))], [m.now, m.before]);
  }
});

test('the split is the one on "Where it went", with the long tail as its last part', () => {
  assert.deepEqual(split(all, 'budget').parts.map((p) => [p.key, p.amount, p.budget]), [['food', 5160, 'food'], ['groceries', 4100, 'groceries'], ['shopping', 2350, 'shopping'], ['travel', 1700, 'travel'], ['unsorted', 950, undefined]]);
  assert.deepEqual(split(food, 'place').parts.map((p) => [p.name, p.amount]), [['Swiggy', 1831], ['Zomato', 900], ['Punjabi Dhaba', 620], ['Sweet shop', 480], ['Udupi Café', 410], ['', 919]]);
  assert.equal(split(food, 'budget').by, 'place');
  assert.equal(split(all, 'day').parts.at(-1)!.key, REST);
});

test('only, without and above work with every look, and a regular charge is found by its name', () => {
  assert.equal(leading(split({ ...food, without: ['Swiggy', 'Zomato'] }, 'place')), 5160 - 1831 - 900);
  assert.equal(leading(split({ ...all, without: ['groceries'] }, 'place')), 14_260 - 4100);
  assert.deepEqual(list({ ...food, above: 480 }).ids.map((id) => ledger.spends.find((s) => s.id === id)!.amount), [620, 510]);
  assert.deepEqual([versus({ ...food, without: ['Swiggy'] }).now, versus({ ...food, without: ['Swiggy'] }).before], [3329, 2530]);
  assert.deepEqual([versus({ ...food, above: 400 }).now, versus({ ...food, above: 400 }).before], [620 + 510 + 480, 720 + 420 + 680]);
  assert.equal(leading(draw({ as: 'total', of: { ...all, names: ['gym'] } }, ledger, NOW)!), 1200);
});

test('a month is explained only beside one that was seen from its start, in rupees', () => {
  const late = { ...ledger, spends: ledger.spends.filter((s) => s.at >= '2026-11-18') };
  assert.deepEqual([versus(food, late).whole, versus(food, late).movers.length, leading(versus(food, late))], [false, 0, 5160]);
  assert.equal(versus(food, { ...ledger, spends: seedSpends }).whole, false);
  assert.equal(versus({ period: 'last_month' }).whole, true);
  const abroad = { ...ledger, told: [{ kind: 'foreign' as const, account: 'ICICI 18', at: '2026-11-13T12:00:00', amount: 8450 }] };
  assert.equal(versus(food, abroad).whole, false);
  // November has no 31st, so all of it stands beside a December that is over.
  assert.equal(versus(food, ledger, new Date('2026-12-31T21:00:00')).before, 4330 + 350 + 340);
});

test('money set aside, investments and a time nobody told are never made up', () => {
  const more: Spend[] = [{ id: 'p', at: '2026-12-26T18:00:00', merchant: 'Dinner', amount: 900, categoryId: 'food', source: 'plan' }, { id: 'd', at: '2026-12-10T12:00:00', merchant: 'Udupi Café', amount: 70, categoryId: 'food', source: 'statement' }];
  const l = { ...ledger, spends: [...ledger.spends, ...more] };
  assert.equal(split(food, 'hour', l).parts.find((p) => p.key === 'no_time')?.amount, 70);
  assert.equal(split(food, 'hour', l).amount, 5230);
  assert.equal(leading(draw({ as: 'total', of: all }, ledger, NOW)!), Number(answer({ kind: 'spent', period: 'this_month' }, ledger, NOW).headline.replace(/\D/g, '')));
  assert.equal(draw({ as: 'route', route: { kind: 'goal' } }, ledger, NOW), undefined);
});

test('days and a part of the day narrow every look, and both months of a comparison', () => {
  const at = (id: string) => new Date(ledger.spends.find((s) => s.id === id)!.at);
  const night: Money = { ...all, time: 'night' };
  const weekend: Money = { ...all, days: 'weekends' };
  assert.ok(list(night).ids.length && list(night).ids.every((id) => at(id).getHours() >= 21 || at(id).getHours() < 5));
  assert.equal(leading(draw({ as: 'total', of: weekend }, ledger, NOW)!) + leading(draw({ as: 'total', of: { ...all, days: 'weekdays' } }, ledger, NOW)!), 14_260);
  for (const x of beside(weekend, 'last_month').slices) assert.ok(x.ids.length && x.ids.every((id) => [0, 6].includes(at(id).getDay())));
  // Friday night goes on into Saturday, and a payment with no time is counted as left out.
  const more = ['2026-12-25T22:00:00', '2026-12-26T01:30:00', '2026-12-25T01:30:00', '2026-12-25T12:00:00'].map((x, i): Spend => ({ id: `n${i}`, at: x, merchant: 'Taxi', amount: 100, categoryId: 'travel', source: 'manual' }));
  const friday = draw({ as: 'list', of: { ...night, span: { from: '2026-12-25', to: '2026-12-25' } }, order: 'latest' }, { ...ledger, spends: more }, NOW) as Of<'list'>;
  assert.deepEqual([friday.ids, friday.untimed], [['n1', 'n0'], 1]);
  assert.deepEqual([beside(night, 'last_month', { ...ledger, spends: [...ledger.spends, more[3]] }).gap, beside(night, 'last_month').gap], ['no_time', undefined]);
});

test('any two slices stand side by side, each with its own amount, count, payments and parts', () => {
  const pairs: [Money, Money][] = [[{ ...all, names: ['Swiggy'] }, { ...all, names: ['Zomato'] }], [food, { ...all, budget: 'shopping' }], [{ ...all, days: 'weekdays' }, { ...all, days: 'weekends' }], [all, { ...all, span: { from: '2026-10-01', to: '2026-10-31' } }]];
  for (const [a, b] of pairs) {
    const d = beside(a, b);
    assert.ok(d.whole);
    for (const [i, of] of [a, b].entries()) {
      const { amount, count, ids, parts } = d.slices[i];
      assert.deepEqual([amount, count], [list(of).amount, list(of).ids.length]);
      assert.deepEqual([paid(ids), sum(parts.map((p) => p.amount)), sum(parts.map((p) => p.count))], [amount, amount, count]);
    }
  }
  assert.deepEqual(beside(...pairs[0]).slices.map((x) => x.amount), [1831, 900]);
  // Only the same money at two times has something to explain.
  assert.deepEqual(pairs.map(([a, b]) => beside(a, b).movers.length > 0), [false, false, false, true]);
  assert.equal(beside(food, food), undefined);
  assert.deepEqual(beside(all, { ...all, span: { from: '2026-05-01', to: '2026-05-31' } }).gap, { back: 7 });
});

test('times counts payments instead of rupees', () => {
  const swiggy: Money = { ...all, names: ['Swiggy'] };
  assert.equal(leading(draw({ as: 'total', of: swiggy, show: 'times' }, ledger, NOW)!), list(swiggy).ids.length);
  const d = draw({ as: 'split', of: food, by: 'place', show: 'times' }, ledger, NOW) as Of<'split'>;
  assert.deepEqual(d.parts.slice(0, -1).map((p) => p.count), d.parts.slice(0, -1).map((p) => p.count).sort((a, b) => b - a));
  assert.equal(leading(draw({ as: 'versus', of: food, than: 'last_month', show: 'times' }, ledger, NOW)!), 9);
});

test('payments picked out are a list with their name, each counted once', () => {
  const [a, b] = list(food).ids;
  assert.deepEqual(draw({ as: 'picked', title: 'Big dinners', ids: [a, b, a, 'gone'] }, ledger, NOW), { as: 'list', of: all, order: 'latest', amount: paid([a, b]), ids: [a, b].sort((x, y) => (ledger.spends.find((s) => s.id === y)!.at < ledger.spends.find((s) => s.id === x)!.at ? -1 : 1)), title: 'Big dinners' });
});

test('a total and then a split of the same money are one answer', () => {
  const looks = (second: Money) => drawAll({ looks: [{ as: 'total', of: food }, { as: 'split', of: second, by: 'place' }] }, ledger, NOW).map((d) => d.as);
  assert.deepEqual([looks({ budget: 'food', period: 'this_month' }), looks(all)], [['split'], ['total', 'split']]);
});

test('a follow-up changes only what it says', () => {
  const last: Money = { ...food, names: ['Swiggy'], without: ['Zomato'], span: { from: '2026-11-01', to: '2026-11-30' }, time: 'night' };
  assert.deepEqual(edited(last, { period: 'last_week' }), { ...food, names: ['Swiggy'], without: ['Zomato'], period: 'last_week', time: 'night' });
  assert.deepEqual(edited(last, { budget: 'shopping', time: null }), { period: 'this_month', budget: 'shopping', span: last.span });
});
