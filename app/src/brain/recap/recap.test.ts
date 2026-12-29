import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Payment } from '../../core/money.ts';
import { upcoming } from '../../core/repeats.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { Skip } from '../../core/types.ts';
import type { Ledger } from '../now.ts';
import { storyOf } from '../story.ts';
import { isDue, recapOf, type Page, type PageKind, type PageOf } from './index.ts';

const NOW = new Date(DEMO_NOW);
const LATER = new Date('2027-01-02T10:00:00');
const sample: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, choices: {} };

let n = 0;
/** 2026-12-05 is a Saturday. */
const pay = (at: string, merchant: string, amount: number, more: Partial<Payment> = {}): Payment => ({ id: `p${++n}`, at: `2026-${at}:00`, merchant, amount, categoryId: 'food', source: 'sms', ...more });
const page = <K extends PageKind>(l: Ledger, is: K, now = NOW, back = 0) => { const r = recapOf(l, now, back); assert.ok(r, 'there is a recap'); return r.pages.find((p: Page): p is PageOf<K> => p.is === is); };
const plus = (...spends: Payment[]): Ledger => ({ ...sample, spends: [...sample.spends, ...spends] });
const isDec = (s: Payment) => s.at.startsWith('2026-12');
/** The sample with another December, and all the pages that don't need one. */
const december = (...spends: Payment[]): Ledger => ({ ...sample, spends: [...sample.spends.filter((s) => !isDec(s)), ...spends] });
const small = (count: number, amount = 100) => Array.from({ length: count }, (_, i) => pay(`12-${String(i + 1).padStart(2, '0')}T09:00`, 'Tea stall', amount));
const visits = (count: number, merchant: string, amount: number, hour = 13, more: Partial<Payment> = {}) => Array.from({ length: count }, (_, i) => pay(`12-${String(i + 8).padStart(2, '0')}T${hour}:10`, merchant, amount, more));

test('the sample month gives the seven pages in order', () => {
  const r = recapOf(sample, NOW, 0)!;
  assert.deepEqual([r.id, r.soFar, r.pages.map((p) => p.is)], ['month:2026-12', true, ['headline', 'danger', 'loyal', 'leak', 'veto', 'goal', 'badge']]);
});

test('headline: the total, as the story of the month says it, beside last month by the same day', () => {
  assert.deepEqual(page(sample, 'headline'), { is: 'headline', total: 14260, count: 50, till: 26, before: { total: 14599, percent: 2, way: 'less' } });
  assert.match(storyOf(sample, NOW, 0, 'en-IN')!.parts[0].line, /\b50 payments\b.*₹14,260\b/);
  assert.deepEqual(page(plus(pay('12-20T13:00', 'Croma', 4000, { categoryId: 'shopping' })), 'headline')!.before, { total: 14599, percent: 25, way: 'more' });
  assert.deepEqual(page(plus(pay('12-20T13:00', 'Croma', 330, { categoryId: 'shopping' })), 'headline')!.before, { total: 14599, percent: 0, way: 'same' });
});

test('headline: a month that is over is held against all of the one before it', () => {
  assert.deepEqual(page(sample, 'headline', LATER, 1), { is: 'headline', total: 14260, count: 50, till: 31, before: { total: 15779, percent: 10, way: 'less' } });
});

test('headline: regular payments are kept apart, and a month not seen whole is no comparison', () => {
  const { total, count } = page(plus(pay('12-20T13:00', 'HDFC Mutual Fund', 5000), pay('12-20T13:00', 'Bajaj Finance', 2400, { purpose: 'loan' })), 'headline')!;
  assert.deepEqual([total, count], [14260, 50]);
  const half = { ...sample, spends: sample.spends.filter((s) => s.at >= '2026-11-20') };
  assert.equal('before' in page(half, 'headline')!, false);
});

test('danger: the day and the hours when most food and shopping money went', () => {
  assert.deepEqual(page(sample, 'danger'), { is: 'danger', weekday: 6, from: 12, to: 20, spent: 2429, count: 4, of: 7510, percent: 32 });
  // Groceries and travel don't move it, however much they are.
  assert.deepEqual(page(plus(pay('12-08T13:00', 'BigBasket', 6000, { categoryId: 'groceries' }), pay('12-08T14:00', 'Uber', 3000, { categoryId: 'travel' })), 'danger'), page(sample, 'danger'));
});

test('danger: silent with too few payments that have a time, too few in the window, or too small a part', () => {
  const sat = (hour: number, amount: number, day = 5) => pay(`12-${String(day).padStart(2, '0')}T${hour}:10`, 'Udupi Café', amount);
  const others = (count: number, amount: number) => Array.from({ length: count }, (_, i) => pay(`12-0${7 + (i % 3)}T${String(9 + i).padStart(2, '0')}:15`, 'Udupi Café', amount));
  const three = [sat(13, 500), sat(14, 500), sat(15, 500)];
  assert.equal(page(december(...three, ...others(4, 100)), 'danger'), undefined, 'seven payments');
  assert.deepEqual(page(december(...three, ...others(5, 100)), 'danger'), { is: 'danger', weekday: 6, from: 12, to: 17, spent: 1500, count: 3, of: 2000, percent: 75 });
  assert.equal(page(december(sat(13, 800), sat(14, 700), ...others(6, 100)), 'danger'), undefined, 'two in the window');
  const evenly = [7, 8, 9, 10].flatMap((day) => [13, 14, 15].map((hour) => sat(hour, 200, day)));
  assert.equal(page(december(sat(13, 210), sat(14, 210), sat(15, 210), ...evenly), 'danger'), undefined, 'Saturday leads with less than a quarter');
  // A statement has no time: those count in the whole, and never in the window.
  const noTime = { ...pay('12-05T12:00', 'Udupi Café', 1000), source: 'statement' as const };
  assert.deepEqual(page(december(...three, ...others(5, 100), noTime), 'danger'), { is: 'danger', weekday: 6, from: 12, to: 17, spent: 1500, count: 3, of: 3000, percent: 50 });
});

test('loyal: the shop with the most money among those visited at least three times', () => {
  assert.deepEqual(page(sample, 'loyal'), { is: 'loyal', shop: 'Swiggy', food: true, visits: 6, spent: 1831, each: 305 });
  assert.equal(page(plus(pay('12-20T13:00', 'Croma', 4000, { categoryId: 'shopping' })), 'loyal')!.shop, 'Swiggy');
  const onceEach = ['Swiggy', 'Zomato', 'DMart', 'Myntra', 'AJIO', 'Croma', 'Blinkit', 'Zepto'].map((s, i) => pay(`12-0${i < 3 ? 5 : 7}T${13 + (i % 3)}:10`, s, 300));
  assert.equal(page(december(...onceEach), 'loyal'), undefined);
  assert.deepEqual(page(plus(...visits(3, 'Decathlon', 1000, 13, { categoryId: 'shopping' })), 'loyal'), { is: 'loyal', shop: 'Decathlon', food: false, visits: 3, spent: 3000, each: 1000 });
  // Neither a cab nor a person is a shop.
  assert.equal(page(plus(...visits(4, 'Uber', 900, 13, { categoryId: 'travel' }), ...visits(4, 'Rohit Sharma', 900, 13, { categoryId: 'other' })), 'loyal')!.shop, 'Swiggy');
});

test('leak: payments under ₹200 without travel, and the three most frequent places', () => {
  assert.deepEqual(page(sample, 'leak'), { is: 'leak', under: 200, count: 9, spent: 1230, places: [{ name: 'Udupi Café', count: 3 }, { name: 'Tea stall', count: 2 }, { name: 'Shree Kirana', count: 1 }] });
  assert.equal(page(december(...small(5)), 'leak')!.count, 5);
  assert.equal(page({ ...december(...small(4), ...visits(3, 'BigBasket', 200, 13, { categoryId: 'groceries' }), ...visits(6, 'Metro', 60, 9, { categoryId: 'travel' })) }, 'leak'), undefined, 'four, with ₹200 and travel left out');
});

test('veto: what they skipped, and silent when they skipped nothing', () => {
  const v = page(sample, 'veto')!;
  assert.deepEqual([v.amount, v.count, v.skips.length, v.cancelled], [2250, 6, 6, []]);
  assert.equal(page({ ...sample, skips: [] }, 'veto'), undefined);
});

const streaming = upcoming(sample.spends, NOW).find((u) => u.merchant === 'Video streaming')!;
const cancelled = (day: string, l = sample): Ledger => ({ ...l, choices: { [streaming.key]: { cancelled: day } } });

test('veto: a plan they cancelled counts once, at one charge, in the month they said so', () => {
  const v = page(cancelled('2026-12-20'), 'veto')!;
  assert.deepEqual([v.amount, v.count, v.cancelled], [2549, 7, [{ name: 'Video streaming', amount: 299 }]]);
  assert.deepEqual(page(cancelled('2026-12-02'), 'veto', new Date('2027-01-20T10:00:00'), 1)!.cancelled.length, 1, 'long after it stopped');
  assert.deepEqual(page(cancelled('2026-11-20'), 'veto')!.cancelled, []);
  const again = plus({ ...sample.spends.find((s) => s.merchant === 'Video streaming')!, id: 'again', at: '2026-12-26T09:00:00' });
  assert.deepEqual(page(cancelled('2026-12-10', again), 'veto')!.cancelled, [], 'it was charged again');
});

test('goal: from the start of the month to now, with the plan and the skips apart', () => {
  const g = page(sample, 'goal')!;
  assert.deepEqual([g.goal, g.thing, g.saved, g.target, g.added, g.fromSkips, Math.round(g.was * 100), Math.round(g.now * 100)], ['Goa trip', 'trip', 9250, 22500, 7000, 2250, 16, 41]);
  assert.equal(page({ ...sample, goal: { ...seedGoal, target: 0 } }, 'goal'), undefined);
  assert.equal(page({ ...sample, goal: { ...seedGoal, id: 'new', startedOn: '2026-12-26', wallet: [] }, skips: seedSkips }, 'goal'), undefined, 'it hasn’t moved');
  assert.equal(page({ ...sample, goal: { ...seedGoal, target: 5000, planDays: 10 } }, 'goal')!.now, 1);
});

const who = (l: Ledger, now = NOW, back = 0) => { const { who: is, count, of } = page(l, 'badge', now, back)!; return of === undefined ? [is, count] : [is, count, of]; };
test('badge: the first that is true, in order', () => {
  assert.deepEqual(who(sample), ['after8', 7, 10]);
  assert.deepEqual(who(cancelled('2026-12-20')), ['slayer', 1]);
  const at = (hour: number, count: number) => visits(count, 'Swiggy', 250, hour);
  const base = [...small(6), ...visits(3, 'Udupi Café', 400)];
  assert.deepEqual(who(december(...base, ...at(23, 4), ...at(13, 4))), ['midnight', 4, 8]);
  assert.deepEqual(who(december(...base, ...at(23, 3), ...at(20, 1), ...at(13, 4))), ['after8', 4, 8]);
  const calm = december(...base, ...at(23, 3), ...at(13, 4));
  assert.deepEqual(who(calm), ['minimalist', 4]);
  const over = { ...calm, categories: seedCategories.map((c) => (c.id === 'food' ? { ...c, limit: 500 } : c)) };
  assert.deepEqual(who(over), ['sayer', 6]);
  assert.deepEqual(who({ ...over, skips: seedSkips.slice(0, 3) }), ['tracker', over.spends.filter(isDec).length]);
  // The limits of a month that is over aren't known.
  assert.deepEqual(who(calm, LATER, 1), ['sayer', 6]);
});

test('with fewer than three pages between the first and the last there is no recap', () => {
  const quiet: Ledger = { ...december(...visits(3, 'Udupi Café', 400)), skips: [] };
  assert.equal(recapOf(quiet, NOW, 0), undefined, 'a shop and the goal');
  const skips: Skip[] = seedSkips.slice(0, 1);
  assert.deepEqual(recapOf({ ...quiet, skips }, NOW, 0)!.pages.map((p) => p.is), ['headline', 'loyal', 'veto', 'goal', 'badge']);
  assert.equal(recapOf({ ...sample, spends: [], skips: [] }, NOW, 0), undefined);
});

test('what they typed or said is not a recorded payment', () => {
  assert.equal(page(plus(pay('12-20T13:00', 'Cash', 500, { source: 'manual' })), 'headline')!.total, 14260);
});

test('a month is offered from the 25th, and any month that is over', () => {
  assert.deepEqual([isDue(new Date(2026, 11, 24), 0), isDue(new Date(2026, 11, 25), 0), isDue(new Date(2026, 11, 3), 1)], [false, true, true]);
});
