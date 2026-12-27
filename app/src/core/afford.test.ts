import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeOffline } from '../services/route.ts';
import { dayIn } from './afford.ts';
import { answer, type AskRoute } from './ask.ts';
import { dayKey } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSkips, seedSpends } from './seed.ts';
import type { Lang } from './types.ts';

const now = new Date(DEMO_NOW); // Saturday 26 December 2026, evening
const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
const hints = seedCategories.map(({ id, name }) => ({ id, name }));
const say = (said: string, lang: Lang = 'en-IN') => {
  const route = routeOffline(said, hints);
  assert.equal(route.kind, 'afford', said);
  return answer(route as Exclude<AskRoute, { kind: 'shop' }>, l, now, lang, said);
};

test('the day somebody means is read in all three languages, and never lies behind them', () => {
  const on = (said: string) => { const d = dayIn(said, now).on; return d && dayKey(d); };
  for (const said of ['dinner on Saturday', 'शनिवार को डिनर', 'शनिवारी जेवण', 'shanivar ko dinner', 'dinner on 2 January', '2 जनवरी को']) assert.equal(on(said), '2027-01-02', said);
  for (const said of ['tomorrow', 'kal', 'कल', 'उद्या', 'on Sunday', 'on the 27th', '27 tarikh ko']) assert.equal(on(said), '2026-12-27', said);
  assert.equal(on('day after tomorrow'), '2026-12-28');
  assert.equal(on('आज रात'), '2026-12-26');
  assert.equal(on('next month'), '2027-01-01');
  assert.equal(on('a 1200 dinner'), undefined);
});

test('a price and a day get an answer about that price and that day', () => {
  // Next Saturday is in January, so December's ₹840 has nothing to do with it.
  const january = say('Can I afford a 1200 dinner on Saturday?');
  assert.equal(january.headline, 'Yes, that fits.');
  assert.match(january.text, /Saturday, 2 January leaves ₹4,800 for food in January, about ₹160 a day/);
  assert.match(say('Can I afford a 500 dinner tomorrow?').text, /tomorrow leaves ₹340 for food this month/);

  const tonight = say('Can I afford a 1200 dinner tonight?');
  assert.equal(tonight.headline, 'Food is ₹360 short for that.');
  assert.match(tonight.text, /^Shopping can cover the rest and still have ₹1,290/);
  // Food has ₹840 left for six days, so it doesn't pay for a watch.
  assert.match(say('Should I buy a 2000 watch?').text, /^It fits from 1 January/);
  assert.match(say('Can I afford a dinner for 5000 tonight?').text, /fits from 1 January/);
  assert.match(say('Can I afford a dinner for 9000 tonight?').text, /more than a whole month for food, ₹6,000/);
});

test('it works in Hindi and Marathi, and for something without a budget', () => {
  assert.match(say('क्या मैं शनिवार को 1200 का खाना खा सकता हूँ?', 'hi-IN').text, /₹4,800/);
  assert.match(say('शनिवारी 1200 चं जेवण परवडेल का?', 'mr-IN').text, /₹4,800/);
  assert.match(say('आज 1200 का डिनर चलेगा?', 'hi-IN').headline, /₹360/);
  assert.match(say('Can I afford 3000 for a gift tomorrow?').text, /₹1,190 for everything else/);
});

test('shops still get the questions that are for them', () => {
  assert.deepEqual(routeOffline('Running shoes under 4000', hints), { kind: 'shop' });
  assert.deepEqual(routeOffline('Can I afford shoes for 3000?', hints), { kind: 'afford', amount: 3000, categoryId: 'shopping' });
  assert.equal(routeOffline('Should I buy a 2000 watch?', hints).kind, 'afford');
  for (const said of ['Can I order dinner?', 'How much did I spend on food in the last 30 days?']) assert.equal(routeOffline(said, hints).kind, 'category_left', said);
});
