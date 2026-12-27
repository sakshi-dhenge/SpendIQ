import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeQuestion, settle } from '../services/route.ts';
import { answer, type AskRoute } from './ask.ts';
import { monthState } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import { spentWhere, topPlaces } from './where.ts';

const NOW = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
const hear = (said: string, last?: AskRoute) => settle(routeQuestion(said, seedCategories), said, last, NOW, seedCategories);
const reply = (said: string, last?: AskRoute) => answer(hear(said, last) as Exclude<AskRoute, { kind: 'shop' }>, ledger, NOW);

test('where the money went adds up to the month’s total on the calendar', () => {
  const rows = spentWhere(seedSpends, NOW);
  assert.equal(rows.reduce((n, r) => n + r.total, 0), monthState(seedCategories, seedSpends, NOW).spent);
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
