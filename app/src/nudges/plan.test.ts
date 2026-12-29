import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Ledger } from '../brain/now.ts';
import { sampleWatches } from '../core/jobsSample.ts';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { dayKey } from '../core/money.ts';
import type { Spend, Told, Wish } from '../core/types.ts';
import { nudgeForNow, planNudges, type Nudge, type NudgeLog } from './plan.ts';

const l: Ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const d = (s: string) => new Date(`${s}:00`);
const wish = (readyAt: string): Wish => ({ id: 'w', addedAt: '', item: 'Jacket', amount: 2000, categoryId: 'shopping', readyAt: d(readyAt).toISOString() });
const spend = (at: string, amount: number, x: Partial<Spend> = {}): Spend => ({ id: at, at: `${at}:00`, merchant: 'Dinner', amount, categoryId: 'food', source: 'moment', ...x });
const dinner = (at = '2026-12-31T18:00') => spend(at, 1200, { id: 'dinner', source: 'plan' });
const log = (n: Nudge): NudgeLog => ({ id: n.id, about: n.about, at: n.when.toISOString() });
const quietBills = { ...l, spends: seedSpends.filter((s) => !s.repeats) };
const times = (ns: Nudge[]) => ns.map((n) => `${dayKey(n.when)} ${n.when.getHours()}:${String(n.when.getMinutes()).padStart(2, '0')} ${n.title}`);
const jobs = { watches: sampleWatches, bought: [], stopped: [] };

test('a charge is mentioned the afternoon before, and opens the conversation', () => {
  const [n] = planNudges(l, d('2026-12-26T09:00'));
  assert.deepEqual([times([n])[0], n.route], ['2026-12-26 16:00 Video streaming takes ₹299 tomorrow', '/ask?begin=debit-Video%20streaming-2026-12-27']);
});

test('a low budget comes up just before their usual ordering time', () => {
  const [n] = planNudges(quietBills, d('2026-12-26T09:00'));
  assert.deepEqual([times([n])[0], n.route], ['2026-12-26 19:30 Food is tight till the month ends', '/ask?begin=budget-food']);
});

test('what they asked for always arrives, however many there are and however far away', () => {
  const plans = [dinner(), spend('2027-02-20T20:30', 800, { id: 'show', merchant: 'Show', source: 'plan' }), spend('2026-12-31T07:00', 90, { id: 'early', merchant: 'Breakfast', source: 'plan' })];
  const asked = planNudges({ ...l, demo: true, jobs, spends: [...seedSpends, ...plans], wishes: [wish('2026-12-31T12:00')], quiet: ['food', 'shopping', 'goal'] }, d('2026-12-26T18:00')).filter((n) => /^(plan|watch|wish)-/.test(n.about));
  assert.deepEqual(times(asked), [
    '2026-12-31 8:00 You set aside ₹90 for breakfast today',
    '2026-12-31 12:01 Still want the jacket?',
    '2026-12-31 17:00 You set aside ₹1,200 for dinner today',
    '2027-01-01 11:00 You put running shoes off till today',
    '2027-02-20 19:30 You set aside ₹800 for show today',
  ]);
});

test('a thing put off comes on its day with the last price seen, and not when it no longer fits or was already shown', () => {
  const plan = (x: Partial<(typeof sampleWatches)[number]>, more: Partial<Ledger> = {}) => planNudges({ ...l, demo: true, jobs: { ...jobs, watches: [{ ...sampleWatches[1], ...x }] }, ...more }, d('2026-12-28T10:00')).filter((n) => n.about.startsWith('watch-'));
  const real = [{ at: '2026-12-26T21:05:00', price: 159_900, shop: 'Decathlon' }];
  assert.equal(plan({ seen: real })[0].body, 'The last price I saw: ₹1,599.');
  assert.equal(plan({ seen: [] })[0].body, 'Shall we look now?');
  assert.deepEqual(plan({ seen: [{ ...real[0], price: 259_900 }] }), [], 'over their limit');
  assert.deepEqual(plan({ seen: real }, { categories: seedCategories.map((c) => (c.id === 'shopping' ? { ...c, limit: 1000 } : c)) }), [], 'more than January has');
  assert.deepEqual(plan({ seen: real, told: '2027-01-01' }), []);
});

test('at most two of our own ideas in any seven days, never two days running, and never at night', () => {
  const charges = [27, 28, 29, 30].map((n) => spend(`2026-11-${n}T08:00`, 90 + n, { merchant: `Plan ${'abcd'[n - 27]}`, repeats: true, source: 'sms' }));
  const busy = { ...l, demo: true, jobs, wishes: [wish('2026-12-27T23:30')], spends: [...quietBills.spends, ...charges, dinner()] };
  // A phone that lives through nine days, planning again every hour and remembering what it said.
  const sent: NudgeLog[] = [];
  for (let t = d('2026-12-24T08:00'); t < d('2027-01-06T00:00'); t = new Date(t.getTime() + 3_600_000)) {
    const next = new Date(t.getTime() + 3_600_000);
    const plan = planNudges(busy, t, sent);
    assert.ok(plan.every((n) => n.when.getHours() >= 8 && n.when.getHours() < 22));
    sent.push(...plan.filter((n) => n.when <= next).map(log));
  }
  const ours = sent.filter((n) => /^(month|debit|budget)-/.test(n.about)).map((n) => Math.floor((Date.parse(n.at) - d('2026-12-24T00:00').getTime()) / 86_400_000));
  assert.ok(ours.length >= 2);
  ours.forEach((day, i) => { assert.ok(i === 0 || day - ours[i - 1] >= 2, `${ours}`); assert.ok(i < 2 || day - ours[i - 2] >= 7, `${ours}`); });
  assert.equal(new Set(sent.map((n) => n.about)).size, sent.length, 'nothing is said twice');
});

test('the most valuable goes first: a charge that can be stopped before a budget that is low', () => {
  const plan = planNudges(l, d('2026-12-25T18:00'));
  assert.deepEqual(times(plan), ['2026-12-26 16:00 Video streaming takes ₹299 tomorrow', '2026-12-28 19:30 Food is tight till the month ends']);
  // The month's story can only come on the 1st, so what is left of the month waits for the next day of ours.
  assert.deepEqual(times(planNudges(l, d('2026-12-30T12:00'))).slice(-2), ['2027-01-01 10:00 Your December', '2027-01-03 10:00 December is done']);
});

test('the first of a month opens its recap, or its story where there is too little for one', () => {
  const first = (of: Ledger) => planNudges(of, d('2026-12-31T21:00')).filter((n) => n.about === 'story-2026-12').map((n) => [n.route, n.title]);
  assert.deepEqual(first(l), [['/recap?back=1', 'Your December']]);
  assert.deepEqual(first({ ...l, skips: [] }), [['/story?back=1', 'Your December, in 30 seconds']]);
});

test('a day that brings something they asked for brings nothing else', () => {
  const on = (x: Partial<Ledger>) => times(planNudges({ ...l, ...x }, d('2026-12-26T09:00'))).filter((x) => x.startsWith('2026-12-26'));
  assert.deepEqual(on({ wishes: [wish('2026-12-26T14:20')] }), ['2026-12-26 14:21 Still want the jacket?']);
});

test('nothing comes up about a budget they silenced, skipped in, bought from this evening, or a habit they removed', () => {
  const now = d('2026-12-26T19:10');
  const tonight = (x: Partial<Ledger>) => planNudges({ ...quietBills, ...x }, now).filter((n) => dayKey(n.when) === '2026-12-26').length;
  assert.equal(tonight({}), 1);
  assert.equal(tonight({ skips: [...seedSkips, { id: 's', at: '2026-12-26T19:05:00', item: 'Biryani', amount: 500, categoryId: 'food', goal: 0 }] }), 0);
  assert.equal(tonight({ spends: [...quietBills.spends, spend('2026-12-26T19:00', 100)] }), 0);
  for (const x of [{ quiet: ['food'] }, { forgotten: ['late_orders'] }]) assert.ok(planNudges({ ...quietBills, ...x }, now).every((n) => n.about !== 'budget-food'));
  assert.ok(planNudges({ ...l, quiet: ['goal'] }, d('2026-12-30T12:00')).every((n) => !n.about.startsWith('month-')));
});

test('an amount of what is left is always from the past, so it stays true whatever they do next', () => {
  const [tight] = planNudges(quietBills, d('2026-12-26T09:00'));
  assert.equal(tight.body, '₹840 was left when you last looked. Ask me before the next one.');
  const [over] = planNudges({ ...quietBills, spends: [...quietBills.spends, spend('2026-12-26T08:30', 1000)] }, d('2026-12-26T09:00'));
  assert.deepEqual([over.title, over.body, over.route], ['Food went ₹160 over', 'Shopping had room when you last looked. Say yes and I’ll move it.', '/ask?begin=budget-food']);
  assert.ok(!/₹/.test(planNudges(l, d('2026-12-30T12:00')).at(-1)!.body));
});

test('a new month clears a low budget', () => {
  assert.ok(planNudges(quietBills, d('2026-12-28T20:00')).every((n) => !n.about.startsWith('budget-') || n.when.getMonth() === 11));
});

test('the same charge can come up again next month', () => {
  const [first] = planNudges(l, d('2026-12-26T09:00'));
  const paid = { ...l, spends: [...seedSpends, spend('2026-12-27T08:00', 299, { merchant: 'Video streaming', repeats: true })] };
  assert.ok(planNudges(paid, d('2027-01-24T09:00'), [log(first)]).some((n) => n.title === 'Video streaming takes ₹299 tomorrow'));
});

test('a wish comes up when it is ready, once, and waits for morning if that is at night', () => {
  const empty = { ...l, spends: [], skips: [] };
  const at = (ready: string) => times(planNudges({ ...empty, wishes: [wish(ready)] }, d('2026-12-26T09:00')));
  assert.deepEqual(at('2026-12-26T14:20'), ['2026-12-26 14:21 Still want the jacket?']);
  for (const night of ['2026-12-26T21:59', '2026-12-26T23:30', '2026-12-27T03:00']) assert.deepEqual(at(night), ['2026-12-27 9:00 Still want the jacket?'], night);
  assert.deepEqual(planNudges({ ...empty, wishes: [wish('2026-12-26T14:20')] }, d('2026-12-28T09:00')), []);
});

test('nothing worth saying means silence', () => {
  assert.deepEqual(planNudges({ ...l, spends: [], skips: [] }, d('2026-12-26T09:00')), []);
});

test('the preview follows the demo clock and never raises a wish early', () => {
  assert.equal(nudgeForNow(l, d('2026-12-26T13:15'))?.title, 'Video streaming takes ₹299 tomorrow');
  assert.equal(nudgeForNow(l, d('2026-12-26T23:04'))?.title, 'Food is tight till the month ends');
  assert.equal(nudgeForNow({ ...l, spends: [...seedSpends, dinner()] }, d('2026-12-31T16:00'))?.title, 'You set aside ₹1,200 for dinner today');
  assert.equal(nudgeForNow({ ...l, spends: [], wishes: [wish('2026-12-26T20:00')] }, d('2026-12-26T19:00')), undefined);
});

test('a plan they kept or cancelled is not mentioned', () => {
  for (const choice of [{ kept: '2026-12-27' }, { cancelled: '2026-12-26' }])
    assert.ok(planNudges({ ...l, choices: { videostreaming: choice } }, d('2026-12-26T09:00')).every((n) => !n.about.startsWith('debit-')));
});

test('a card bill is spoken of once, two days before its day, and not after it is paid', () => {
  const bill = (told: Told[]) => planNudges({ ...l, told, spends: [] }, new Date('2027-01-02T09:00:00')).filter((n) => n.about.startsWith('bill-'));
  const due: Told = { kind: 'bill', account: 'SBI Card 82', at: '2026-12-18T09:00:00', amount: 6320, due: '2027-01-05' };
  assert.deepEqual(bill([due]).map((n) => [n.when.getDate(), n.when.getHours(), n.route]), [[3, 10, '/ask?begin=bill-SBI%20Card%2082-2027-01-05']]);
  assert.deepEqual(bill([due, { kind: 'paid', account: 'SBI Card 82', at: '2026-12-30T09:00:00', amount: 6320 }]), []);
});

test('“tell me when food passes” is said once a month, when it has, in their language, and never at night', () => {
  const tells = [{ categoryId: 'food', amount: 5000 }];
  const told = (at: string, more: Partial<Ledger> = {}, sent: NudgeLog[] = []) => planNudges({ ...l, tells, ...more }, d(at), sent).filter((n) => n.about.startsWith('tell-'));
  const [n] = told('2026-12-26T14:00');
  assert.deepEqual([times([n])[0], n.about, n.route], ['2026-12-26 14:05 Food has reached ₹5,000', 'tell-2026-12-5000-food', '/ask?begin=tell-2026-12-5000-food']);
  assert.equal(told('2026-12-26T23:30')[0].when.getHours(), 8);
  assert.deepEqual(told('2026-12-27T14:00', {}, [log(n)]), [], 'once is enough');
  assert.deepEqual(told('2026-12-26T14:00', { tells: [{ categoryId: 'food', amount: 5161 }] }), [], 'not before it is there');
  assert.deepEqual(told('2026-12-31T23:00'), [], 'tomorrow is another month');
  // They asked, so it doesn't use up what we may say of our own accord, and a silenced budget is still told.
  assert.equal(told('2026-12-26T14:00', { quiet: ['food'] }).length, 1);
  for (const lang of ['hi-IN', 'mr-IN'] as const) assert.match(told('2026-12-26T14:00', { profile: { ...seedProfile, lang } })[0].title, /[\u0900-\u097f].*₹5,000/);
});
