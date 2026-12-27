import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { dayKey } from '../core/money.ts';
import type { Spend, Wish } from '../core/types.ts';
import { NUDGES_A_DAY, nudgeForNow, planNudges, type Nudge, type NudgeLedger } from './plan.ts';

const l: NudgeLedger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, forgotten: [] };
const d = (s: string) => new Date(`${s}:00`);
const wish = (readyAt: string): Wish => ({ id: 'w', addedAt: '', item: 'Jacket', amount: 2000, categoryId: 'shopping', readyAt: d(readyAt).toISOString() });
const spend = (at: string, amount: number, x: Partial<Spend> = {}): Spend => ({ id: at, at: `${at}:00`, merchant: 'Dinner', amount, categoryId: 'food', source: 'moment', ...x });
const log = (n: Nudge) => ({ id: n.id, about: n.about, at: n.when.toISOString() });
const quietBills = { ...l, spends: seedSpends.filter((s) => !s.repeats) };

test('a charge is mentioned the afternoon before, and opens repeat charges', () => {
  const [n] = planNudges(l, d('2026-12-26T09:00'));
  assert.equal(n.title, 'Video streaming takes ₹299 tomorrow');
  assert.deepEqual([n.when.getTime(), n.route], [d('2026-12-26T16:00').getTime(), '/repeats']);
});

test('the food budget comes up just before the usual ordering time', () => {
  const [n] = planNudges(quietBills, d('2026-12-26T09:00'));
  assert.equal(n.title, '₹840 for food till the month ends');
  assert.match(n.body, /leaves ₹168 a day from tomorrow/);
  assert.deepEqual([n.when.getTime(), n.route], [d('2026-12-26T19:30').getTime(), '/moment?categoryId=food']);
});

test('one a day at most, never at night, and never the same subject two days running', () => {
  const busy = { ...l, wishes: [wish('2026-12-27T23:30')], spends: [...seedSpends, spend('2026-11-28T08:00', 99, { merchant: 'News', repeats: true })] };
  for (let h = 0; h < 24; h++) {
    const plan = planNudges(busy, new Date(2026, 11, 26, h, 10));
    const days = plan.map((n) => dayKey(n.when));
    for (const day of days) assert.ok(days.filter((x) => x === day).length <= NUDGES_A_DAY);
    assert.ok(plan.every((n) => n.when.getHours() >= 8 && n.when.getHours() < 22));
    plan.slice(1).forEach((n, i) => {
      const gap = Math.round((d(`${dayKey(n.when)}T00:00`).getTime() - d(`${dayKey(plan[i].when)}T00:00`).getTime()) / 86_400_000);
      assert.ok(n.about !== plan[i].about || gap > 1);
    });
  }
});

test('a planned day stays true whatever is spent before it', () => {
  const later = planNudges(quietBills, d('2026-12-26T20:00'));
  assert.equal(later[0].title, 'Food is tight till the month ends');
  assert.ok(later.every((n) => !/₹/.test(n.title + n.body)));
  const over = planNudges({ ...quietBills, spends: [...quietBills.spends, spend('2026-12-26T19:00', 1000)] }, d('2026-12-26T20:00'));
  assert.equal(over[0].title, 'Food is over for this month');
  assert.ok(!/₹/.test(over[0].title + over[0].body));
});

test('a new month clears a tight budget', () => {
  assert.ok(planNudges(quietBills, d('2026-12-26T09:00')).every((n) => n.when.getMonth() === 11));
});

test('a new plan remembers what was already said', () => {
  const [first] = planNudges(l, d('2026-12-26T09:00'));
  const next = planNudges(l, d('2026-12-26T17:00'), [log(first)]);
  assert.ok(next.every((n) => dayKey(n.when) !== '2026-12-26'));
  const [food] = planNudges(quietBills, d('2026-12-26T09:00'));
  assert.ok(planNudges(quietBills, d('2026-12-27T09:00'), [log(food)]).every((n) => dayKey(n.when) !== '2026-12-27'));
});

test('the same charge can come up again next month', () => {
  const [first] = planNudges(l, d('2026-12-26T09:00'));
  const paid = { ...l, spends: [...seedSpends, spend('2026-12-27T08:00', 299, { merchant: 'Video streaming', repeats: true })] };
  assert.ok(planNudges(paid, d('2027-01-24T09:00'), [log(first)]).some((n) => n.title === 'Video streaming takes ₹299 tomorrow'));
});

test('a wish comes up when it is ready, once, and waits for morning if that is at night', () => {
  const empty = { ...l, spends: [], skips: [] };
  const at = (ready: string) => planNudges({ ...empty, wishes: [wish(ready)] }, d('2026-12-26T09:00'));
  assert.deepEqual(at('2026-12-26T14:20').map((n) => [n.when.getTime(), n.route]), [[d('2026-12-26T14:21').getTime(), '/wishlist']]);
  assert.deepEqual(at('2026-12-26T23:30').map((n) => n.when.getTime()), [d('2026-12-27T09:00').getTime()]);
  assert.deepEqual(at('2026-12-26T21:59').map((n) => n.when.getTime()), [d('2026-12-27T09:00').getTime()]);
  const [said] = at('2026-12-26T14:20');
  assert.deepEqual(planNudges({ ...empty, wishes: [wish('2026-12-26T14:20')] }, d('2026-12-28T09:00'), [log(said)]), []);
});

test('nothing worth saying means silence', () => {
  assert.deepEqual(planNudges({ ...l, spends: [], skips: [] }, d('2026-12-26T09:00')), []);
});

test('a removed trait is never used', () => {
  assert.deepEqual(planNudges({ ...quietBills, forgotten: ['late_orders'] }, d('2026-12-26T09:00')), []);
});

test('the last evening makes no promise about tomorrow', () => {
  const [n] = planNudges(quietBills, d('2026-12-31T09:00'));
  assert.ok(n.title.startsWith('₹840') && !n.body.includes('tomorrow'));
});

test('an overspent budget comes with a way to absorb it', () => {
  const [n] = planNudges({ ...quietBills, spends: [...quietBills.spends, spend('2026-12-26T08:30', 1000)] }, d('2026-12-26T09:00'));
  assert.deepEqual([n.title, n.body, n.route], ['Food is ₹160 over', 'Shopping has room. Moving ₹160 keeps your month on plan.', '/']);
});

test('the preview follows the demo clock and never raises a wish early', () => {
  assert.equal(nudgeForNow(l, d('2026-12-26T13:15'))?.title, 'Video streaming takes ₹299 tomorrow');
  assert.equal(nudgeForNow(l, d('2026-12-26T23:04'))?.title, '₹840 for food till the month ends');
  assert.equal(nudgeForNow({ ...l, spends: [], wishes: [wish('2026-12-26T20:00')] }, d('2026-12-26T19:00')), undefined);
});

test('a plan they kept or cancelled is not mentioned', () => {
  for (const choice of [{ kept: '2026-12-27' }, { cancelled: '2026-12-26' }])
    assert.ok(planNudges({ ...l, choices: { videostreaming: choice } }, d('2026-12-26T09:00')).every((n) => n.route !== '/repeats'));
});
