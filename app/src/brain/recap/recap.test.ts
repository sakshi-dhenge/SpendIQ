import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyBook } from '../../core/about.ts';
import { withSample } from '../../core/aboutSample.ts';
import { bookOf, isSpent, monthOf } from '../../core/book.ts';
import { dayKey, type Payment } from '../../core/money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { Skip, Spend } from '../../core/types.ts';
import { answerTo, isDue, recapOf, type Page, type PageKind, type PageOf, type RecapLedger } from './index.ts';
import { thingIn } from './things.ts';

const NOW = new Date(DEMO_NOW);
const { verdicts } = withSample({ book: emptyBook, verdicts: [] }, 'en-IN');
const sample: RecapLedger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, choices: {}, opened: { videostreaming: new Date(2026, 10, 21) }, verdicts };

let n = 0;
const pay = (month: number, day: number, merchant: string, amount: number, more: Partial<Spend> = {}): Payment => ({ id: `p${++n}`, at: `2026-${month}-${String(day).padStart(2, '0')}T13:00:00`, merchant, amount, categoryId: 'food', source: 'sms', ...more });
const page = <K extends PageKind>(l: RecapLedger, is: K, now = NOW, back = 0) => recapOf(l, now, back)?.pages.find((p: Page): p is PageOf<K> => p.is === is);
const has = (l: RecapLedger, is: PageKind, now = NOW, back = 0) => { const r = recapOf(l, now, back); assert.ok(r, 'there is a recap'); return r.pages.some((p) => p.is === is); };
const but = (gone: (s: Payment) => boolean): RecapLedger => ({ ...sample, spends: sample.spends.filter((s) => !gone(s)) });
const on = (d: Date) => dayKey(d);
const isDec = (s: Spend) => s.at.startsWith('2026-12');

test('the sample month gives the seven pages of the design, in order', () => {
  const r = recapOf(sample, NOW, 0)!;
  assert.deepEqual([r.id, r.soFar, r.pages.map((p) => p.is)], ['month:2026-12', true, ['cover', 'story', 'habit', 'unbought', 'worth', 'decide', 'ahead']]);
});

test('cover: opens with the headphones, and no budget is over', () => {
  const c = page(sample, 'cover')!;
  assert.deepEqual([c.lead.is, c.budgets], ['story', { count: 4, low: ['food', 'groceries'], over: [] }]);
  const over = page({ ...sample, categories: seedCategories.map((x) => (x.id === 'food' ? { ...x, limit: 3000 } : x)) }, 'cover')!;
  assert.deepEqual(over.budgets?.over, ['food']);
});

test('cover: without one big payment it opens with the habit, and without that with what they did not buy', () => {
  const noBig = but((s) => s.merchant === 'Croma');
  assert.equal(page(noBig, 'cover')!.lead.is, 'habit');
  assert.equal(page({ ...noBig, spends: noBig.spends.map((s) => (isDec(s) && /Swiggy|Zomato|Uber|Ola|Rapido/.test(s.merchant) ? { ...s, merchant: 'Tea stall' } : s)) }, 'cover')!.lead.is, 'unbought');
});

test('story: December is lower until the headphones are taken out', () => {
  const s = page(sample, 'story')!;
  assert.deepEqual([s.now, s.before, s.less, s.till], [14260, 14599, 339, 26]);
  assert.deepEqual([s.big.shop, s.big.amount, on(s.big.on), s.big.item, s.big.thing], ['Croma', 3499, '2026-11-06', 'Headphones', 'headphones']);
  assert.deepEqual(s.without, { before: 11100, more: 3160 });
  assert.deepEqual([s.lines.now.length, s.lines.now.at(-1), s.lines.before.at(-1), s.lines.without.at(-1)], [26, 14260, 14599, 11100]);
  assert.deepEqual([s.lines.before[4], s.lines.before[5], s.lines.without[5]], [2120, 5619, 2120]);
});

test('story: silent when no one payment turns it around, or last month was not seen whole', () => {
  assert.equal(has(but((s) => s.merchant === 'Croma'), 'story'), false);
  assert.equal(has(but((s) => s.at.startsWith('2026-10') || (s.at.startsWith('2026-11') && s.at < '2026-11-06')), 'story'), false);
});

test('story: a month that is over is held against all of the one before it', () => {
  const total = (month: number) => bookOf(sample.spends).months.get(monthOf(new Date(2026, month, 1)))!.filter(isSpent).reduce((n, e) => n + e.s.amount, 0);
  const s = page({ ...sample, spends: [...sample.spends, pay(10, 31, 'Croma', 9000, { categoryId: 'shopping' })] }, 'story', new Date('2026-12-03T10:00:00'), 1)!;
  assert.deepEqual([s.now, s.before, s.big.amount, s.till], [total(10), total(9) + 9000, 9000, 30]);
  assert.deepEqual([s.lines.now.at(-1), s.lines.before.at(-1)], [s.now, s.before]);
});

test('habit: ten orders, seven of them from 8 pm, against eight by this day in November', () => {
  assert.deepEqual(page(sample, 'habit'), { is: 'habit', of: 'orders', count: 10, spent: 2731, late: 7, before: { count: 8, spent: 2780 }, till: 26 });
  const untimed = { ...sample, spends: sample.spends.map((s) => (s.id === 'demo-6' ? { ...s, at: '2026-12-04T12:00:00' } : s)) };
  const h = page(untimed, 'habit')!;
  assert.equal('late' in h, false);
});

test('habit: with fewer orders the cabs speak, and without those nobody does', () => {
  const few = but((s) => isDec(s) && /Swiggy/.test(s.merchant));
  assert.deepEqual(page(few, 'habit'), { is: 'habit', of: 'cabs', count: 5, spent: 1100, each: 220, metro: { count: 10, spent: 600, each: 60 }, swaps: 2, keeps: 320 });
  assert.equal(has({ ...few, spends: few.spends.filter((s) => !(isDec(s) && s.merchant === 'Uber')) }, 'habit'), false);
});

test('unbought: three days with nothing bought, and something passed on each time', () => {
  const u = page(sample, 'unbought')!;
  assert.deepEqual(u.quiet.map((d) => [on(d.on), d.skips.map((s) => [s.item, s.amount, s.budget])]), [
    ['2026-12-03', [['Dinner order', 349, 'food']]], ['2026-12-09', [['Coffee', 120, 'food']]], ['2026-12-16', [['Sunglasses', 799, 'shopping']]],
  ]);
  assert.deepEqual([u.count, u.amount, u.largest.item, u.largest.thing], [6, 2250, 'Sunglasses', 'sunglasses']);
});

test('unbought: under two such days only the skips are told, and with no skips there is no page', () => {
  const bought = { ...sample, spends: [...sample.spends, pay(12, 3, 'Tea stall', 20), pay(12, 9, 'Tea stall', 20)] };
  const u = page(bought, 'unbought')!;
  assert.deepEqual([u.quiet, u.skips.length], [[], 6]);
  assert.equal(has({ ...sample, skips: [] }, 'unbought'), false);
});

test('unbought: a day before we could read payments, or after the last one, is not a quiet day', () => {
  const skip = (day: number): Skip => ({ id: `k${day}`, at: `2026-12-${day}T21:00:00`, item: 'Jacket', amount: 900, categoryId: 'shopping' });
  const joined = { ...sample, joinedOn: '2026-12-10', spends: sample.spends.filter((s) => s.at >= '2026-12-10') };
  assert.deepEqual(recapOf(joined, NOW, 0)?.pages.flatMap((p) => (p.is === 'unbought' ? p.quiet : [])) ?? [], []);
  const stale = { ...sample, spends: sample.spends.filter((s) => s.at < '2026-12-20'), skips: [...seedSkips, skip(22), skip(24)] };
  assert.deepEqual(page(stale, 'unbought')!.quiet.map((d) => d.on.getDate()), [3, 9, 16]);
});

test('worth: the kurta, its two earlier prices, and what they say about other things', () => {
  const w = page(sample, 'worth')!;
  assert.deepEqual([w.bought.item, w.bought.shop, w.bought.amount, on(w.bought.on)], ['Kurta', 'AJIO', 951, '2026-12-12']);
  assert.deepEqual(w.earlier.map((x) => [x.amount, on(x.on)]), [[1450, '2026-10-23'], [1850, '2026-11-08']]);
  assert.deepEqual(w.said, [{ subject: 'Filter coffee', yes: 4, of: 4 }, { subject: 'Late-night dessert', yes: 1, of: 4 }]);
  assert.deepEqual(page({ ...sample, removed: ['worth:Filter coffee'] }, 'worth')!.said.map((s) => s.subject), ['Late-night dessert']);
});

test('worth: with one earlier price only this one is shown, and with no item name there is no page', () => {
  const w = page(but((s) => s.at.startsWith('2026-10') && s.item === 'Kurta'), 'worth')!;
  assert.deepEqual([w.earlier, w.bought.item], [[], 'Dinner']);
  assert.equal(has({ ...sample, spends: sample.spends.map(({ item: _, ...s }) => s) }, 'worth'), false);
});

test('worth: an answer belongs to the purchase it came after, and the page stays the same', () => {
  const w = page(sample, 'worth')!;
  const say = (at: string, worth: boolean) => ({ subject: 'kurta', worth, at });
  assert.equal(answerTo(w, [say('2026-11-09T10:00:00', true)]), undefined);
  assert.equal(answerTo(w, [say('2026-11-09T10:00:00', true), say('2026-12-26T23:10:00', false)]), false);
  assert.equal(page({ ...sample, verdicts: [...verdicts, say('2026-12-26T23:10:00', true)] }, 'worth')!.bought.id, w.bought.id);
});

test('decide: the plan that renews tomorrow, and when it was last opened', () => {
  const d = page(sample, 'decide')!;
  assert.deepEqual([d.charge.merchant, d.charge.amount, d.charge.inDays, on(d.charge.on), on(d.opened!), d.thing], ['Video streaming', 299, 1, '2026-12-27', '2026-11-21', 'streaming']);
  assert.equal('opened' in page({ ...sample, opened: undefined }, 'decide')!, false);
  assert.equal(has({ ...sample, choices: { videostreaming: { kept: '2026-12-27' } } }, 'decide'), false);
});

test('decide: a landlord, house help or an unknown payee never gets there', () => {
  const monthly = (merchant: string, amount: number, more: Partial<Spend> = {}) => [10, 11].map((m) => pay(m, 28, merchant, amount, { categoryId: 'other', repeats: true, ...more })).concat(pay(9, 28, merchant, amount, { categoryId: 'other', repeats: true, at: '2026-09-28T13:00:00', ...more }));
  const l = but((s) => s.merchant === 'Video streaming');
  for (const rows of [monthly('Ramesh Kumar', 12000), monthly('Sunita Bai', 2500), monthly('Unknown payee', 499), monthly('Bajaj Finance', 2400, { purpose: 'loan' })])
    assert.equal(has({ ...l, spends: [...l.spends, ...rows] }, 'decide'), false, rows[0].merchant);
});

test('ahead: Goa comes nine days early, and two fewer orders would keep 540', () => {
  const a = page(sample, 'ahead')!;
  assert.ok(a.end.how === 'early');
  assert.deepEqual([a.end.goal, on(a.end.on), on(a.end.was), a.end.days, a.end.skips], ['Goa trip', '2027-02-17', '2027-02-26', 9, 6]);
  assert.deepEqual([a.fewer, a.ways], [{ of: 'orders', count: 2, keeps: 540 }, true]);
});

test('ahead: on track with little skipped, and what the month has left with no goal', () => {
  const calm = page({ ...sample, skips: seedSkips.slice(2, 3) }, 'ahead', NOW)!;
  assert.deepEqual([calm.end.how, calm.end.how === 'on_track' && on(calm.end.on)], ['on_track', '2027-02-26']);
  const none = page({ ...sample, goal: { ...seedGoal, target: 0 } }, 'ahead')!;
  assert.deepEqual(none.end, { how: 'left', left: 4190 });
});

test('a spend that was typed, spoken or planned changes nothing', () => {
  const plain = recapOf(sample, NOW, 0);
  for (const source of ['moment', 'voice', 'manual', 'plan'] as const) {
    const told = [pay(12, 3, 'Swiggy', 5000, { source, item: 'Dinner' }), pay(11, 8, 'Croma', 90000, { source }), pay(12, 25, 'AJIO', 700, { source, item: 'Kurta', categoryId: 'shopping' })];
    assert.deepEqual(recapOf({ ...sample, spends: [...sample.spends, ...told] }, NOW, 0), plain, source);
  }
  for (const source of ['receipt', 'statement', 'upi_lite'] as const)
    assert.equal(page({ ...sample, spends: [...sample.spends, pay(12, 20, 'Swiggy', 100, { source })] }, 'habit')!.count, 11, source);
  const found = pay(12, 20, 'Swiggy', 100, { source: 'manual' });
  assert.equal(page({ ...sample, spends: [...sample.spends, { ...found, matchedIds: ['sms:1'] }] }, 'habit')!.count, 11, 'typed, and then found in a message');
});

test('under three strong facts there is no recap', () => {
  assert.equal(recapOf({ ...sample, spends: seedSpends.filter((s) => s.at >= '2026-12-18'), joinedOn: '2026-12-18', skips: [] }, NOW, 0), undefined);
  assert.equal(recapOf({ ...sample, spends: [], skips: [] }, NOW, 0), undefined);
});

test('a month from long ago is told without what comes next', () => {
  const late = recapOf(sample, new Date('2027-02-10T10:00:00'), 2);
  for (const is of ['worth', 'decide', 'ahead'] as const) assert.equal(late?.pages.some((p) => p.is === is) ?? false, false);
});

test('it is offered for a month that is over, and from the 25th for this one', () => {
  assert.deepEqual([isDue(new Date(2026, 11, 24), 0), isDue(NOW, 0), isDue(new Date(2027, 0, 2), 1)], [false, true, true]);
});

test('only a thing we have a picture of gets one', () => {
  assert.deepEqual(['Headphones', 'Earphones case', 'Sunglasses', 'Pizza', 'Kurta', undefined].map(thingIn), ['headphones', undefined, 'sunglasses', 'pizza', undefined, undefined]);
});
