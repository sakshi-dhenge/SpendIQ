import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { nowCards, upcoming, type Ledger } from './now.ts';
import { learn } from './traits.ts';

const l: Ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const at = (t: string) => new Date(`2026-12-26T${t}:00`);

test('the lead card follows the time of day', () => {
  assert.equal(nowCards(l, at('08:30'))[0].kind, 'today');
  assert.equal(nowCards(l, at('14:00'))[0].kind, 'debit');
  assert.equal(nowCards(l, new Date(DEMO_NOW))[0].kind, 'risk_hour');
});

test('a trait the person removed does not come back as a card', () => {
  const now = new Date(DEMO_NOW);
  const forgotten = learn(l.spends, l.skips, l.categories, l.profile.lang).map((x) => x.id);
  assert.ok(forgotten.length > 0);
  assert.ok(nowCards({ ...l, forgotten }, now).every((c) => c.kind !== 'risk_hour'));
});

test('tomorrow’s repeat charge is found from last month', () => {
  const [u] = upcoming(seedSpends, new Date(DEMO_NOW));
  assert.deepEqual([u.merchant, u.amount, u.inDays], ['Video streaming', 299, 1]);
});

test('a charge on the 31st lands on the last day of a shorter month', () => {
  const s = [{ id: 'a', at: '2027-01-31T08:00:00', merchant: 'Rent app', amount: 10, categoryId: 'other', source: 'sms' as const, repeats: true }];
  assert.equal(upcoming(s, new Date('2027-02-10T10:00:00'))[0].on.getDate(), 28);
});

test('a wish is raised only after its 24 hours', () => {
  const wish = { id: 'w', addedAt: '', item: 'Jacket', amount: 2000, categoryId: 'shopping', readyAt: '2026-12-26T20:00:00' };
  assert.notEqual(nowCards({ ...l, wishes: [wish] }, at('19:00'))[0].kind, 'wish');
  assert.equal(nowCards({ ...l, wishes: [wish] }, at('21:00'))[0].kind, 'wish');
});

test('an empty ledger gives calm cards and no invented traits', () => {
  const empty = { ...l, spends: [], skips: [] };
  assert.deepEqual(learn([], [], seedCategories), []);
  assert.ok(nowCards(empty, at('22:00')).every((c) => !['tight', 'risk_hour', 'debit', 'review'].includes(c.kind)));
});

test('traits quote real evidence', () => {
  const late = learn(seedSpends, seedSkips, seedCategories).find((t) => t.id === 'late_orders');
  const food = seedSpends.filter((s) => s.categoryId === 'food');
  const n = food.filter((s) => new Date(s.at).getHours() >= 20).length;
  assert.ok(late?.evidence.endsWith(`${n} of ${food.length} food spends.`));
});

test('going over offers a budget that can cover it, and the month total holds', () => {
  const spend = { id: 'x', at: '2026-12-26T22:00:00', merchant: 'Party platter', amount: 1200, categoryId: 'food', source: 'moment' as const };
  const [card] = nowCards({ ...l, spends: [...seedSpends, spend] }, new Date(DEMO_NOW));
  assert.equal(card.id, 'over');
  assert.deepEqual(card.action?.do, { kind: 'move', from: 'shopping', to: 'food', amount: 360 });
});

test('the morning card says how yesterday changed today', () => {
  const body = (d: string) => nowCards(l, new Date(d)).find((k) => k.kind === 'today')!.body;
  assert.match(body('2026-12-27T08:10:00'), /Up from ₹698/);
  assert.match(body('2026-12-26T08:10:00'), /down from ₹720/);
});

test('a used-up budget never offers zero rupees a day', () => {
  const spend = { id: 'x', at: '2026-12-26T22:00:00', merchant: 'Dinner', amount: 840, categoryId: 'food', source: 'moment' as const };
  const [card] = nowCards({ ...l, spends: [...seedSpends, spend] }, new Date(DEMO_NOW));
  assert.equal(card.id, 'spent');
  assert.ok(!`${card.title} ${card.body}`.includes('₹0'));
});

test('home always has a card, even at night with the goal reached and nothing spent', () => {
  const done = { ...l, spends: [], goal: { ...seedGoal, target: 3000 } };
  for (const t of ['02:00', '08:30', '14:00', '19:00', '23:30']) assert.ok(nowCards(done, at(t)).length > 0, t);
  assert.equal(nowCards(done, at('23:30'))[0].id, 'reached');
});

test('an overspent budget is raised before one that is exactly used up', () => {
  const spend = (id: string, categoryId: string, amount: number) => ({ id, at: '2026-12-20T12:00:00', merchant: id, amount, categoryId, source: 'manual' as const });
  const [card] = nowCards({ ...l, spends: [spend('a', 'food', 6000), spend('b', 'shopping', 4200)] }, new Date(DEMO_NOW));
  assert.deepEqual(card.action?.do, { kind: 'move', from: 'travel', to: 'shopping', amount: 200 });
});

test('someone who joins partway through a month is never told an amount is comfortable', () => {
  const fresh = { ...l, spends: [], skips: [], goal: { ...seedGoal, startedOn: '2026-12-26' } };
  assert.deepEqual([nowCards(fresh, at('08:30'))[0].kind, nowCards(fresh, at('08:30')).some((k) => k.kind === 'today')], ['learn', false]);
  const told = { ...fresh, spends: seedSpends };
  assert.equal(nowCards(told, at('08:30'))[0].kind, 'today');
  assert.equal(nowCards(fresh, new Date('2027-01-01T08:30:00'))[0].kind, 'today');
});
