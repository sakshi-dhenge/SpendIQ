import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeQuestion, settle } from '../services/route.ts';
import { answer, type AskRoute } from './ask.ts';
import { monthState } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import type { Spend } from './types.ts';
import { spentWhere, splitOf, topPlaces } from './where.ts';

const NOW = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
const hear = (said: string, last?: AskRoute) => settle(routeQuestion(said, seedCategories), said, last, NOW, seedCategories);
const reply = (said: string, last?: AskRoute) => answer(hear(said, last) as Exclude<AskRoute, { kind: 'shop' }>, ledger, NOW);

test('where the money went adds up to the month’s total on the calendar', () => {
  const rows = spentWhere(seedSpends, NOW);
  const budgeted = splitOf(seedSpends, seedCategories, NOW).filter((r) => seedCategories.some((c) => c.id === r.id));
  assert.equal(budgeted.reduce((n, r) => n + r.total, 0), monthState(seedCategories, seedSpends, NOW).spent);
  // The two places no budget covers.
  assert.equal(rows.reduce((n, r) => n + r.total, 0), monthState(seedCategories, seedSpends, NOW).spent + 950);
  assert.deepEqual([topPlaces(rows)[0].name, topPlaces(rows)[0].total, topPlaces(rows)[0].count], ['Swiggy', 1831, 6]);
});

test('a question about one brand is answered for that brand, in three languages', () => {
  for (const said of ['How much did I spend on Swiggy this month?', 'Swiggy pe kitna gaya', 'स्विगी पर कितना ख़र्च हुआ?', 'स्विगीवर किती खर्च झाला?']) assert.equal(reply(said).headline, '₹1,831', said);
  for (const said of ['ज़ोमैटो पर कितना खर्च हुआ?', 'जोमैटो पे कितना गया', 'झोमॅटोवर किती खर्च झाला?']) assert.equal(reply(said).headline, '₹900', said);
  assert.equal(reply('अमेज़न पर कितना खर्च किया?').headline, '₹500');
  assert.equal(reply('and Zomato?', hear('How much did I spend on Swiggy?')).headline, '₹900');
  assert.deepEqual(hear('and food?', hear('How much did I spend on Swiggy?')), { kind: 'spent', period: 'this_month', categoryId: 'food' });
});

test('a brand in a sentence about something else changes nothing', () => {
  assert.equal(hear('How much is left for Swiggy?').kind, 'category_left');
  assert.equal(hear('How much did I spend on food this month?').kind, 'spent');
  assert.equal((hear('How much did I spend on food this month?') as { place?: string }).place, undefined);
});

test('“where did my money go” names the places that got the most', () => {
  for (const said of ['Where did my money go this month?', 'paisa kahan gaya', 'मेरा पैसा कहाँ गया?', 'माझे पैसे कुठे गेले?']) {
    const a = reply(said);
    assert.equal(a.open, '/where', said);
    assert.match(a.lines![0], /^Swiggy ₹1,831, 6 orders$/);
  }
});

test('the split covers every rupee once: a chosen budget wins, the name comes next, and the rest waits at the end', () => {
  const buy = (merchant: string, amount: number, x: Partial<Spend> = {}): Spend => ({ id: merchant, merchant, amount, at: '2026-12-12T10:00:00', categoryId: 'other', source: 'sms', ...x });
  const more = [buy('Apollo Pharmacy', 400), buy('Swiggy', 250), buy('Qwertyzon', 9000), buy('Nakshatra', 300, { categoryId: 'shopping' }), buy('Asdfghjk', 70, { place: { name: 'Asha Salon', kind: 'local', by: 'ai' } }), buy('Goa trip', 5000, { source: 'plan' })];
  const rows = splitOf([...seedSpends, ...more], seedCategories, NOW);
  const of = (id: string) => rows.find((r) => r.id === id)!;
  assert.equal(rows.reduce((n, r) => n + r.total, 0), 14260 + 400 + 250 + 9000 + 300 + 70);
  assert.deepEqual([of('health').total, of('food').total, of('shopping').total, of('local').places[0].name], [400, 5160 + 250, 2350 + 300, 'Asha Salon']);
  assert.deepEqual([rows.at(-1)!.id, rows.at(-1)!.total], ['unsorted', 9950]);
  // Taken out of every budget by the person, it doesn't come back under Food.
  assert.deepEqual(splitOf([buy('Zomatocybs', 500, { needsReview: false })], seedCategories, NOW).map((r) => r.id), ['local']);
});
