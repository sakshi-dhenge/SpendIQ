import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answer } from './ask.ts';
import { oneDecimal, rupees, shortRupees } from './format.ts';
import { categoryState, cumulative, goalState, mergeSpends, monthlyPlan, onlyMail, monthState, todayState, toldFor, weigh } from './money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from './seed.ts';
import type { Spend } from './types.ts';

const now = new Date(DEMO_NOW);
const [food, , groceries] = seedCategories;

test('demo month matches every figure in the locked design', () => {
  const m = monthState(seedCategories, seedSpends, now);
  assert.deepEqual([m.spent, m.left, m.perDay, m.daysToGo], [13310, 4190, 698, 6]);
  assert.equal(categoryState(food, seedSpends, now).left, 840);
  assert.equal(categoryState(food, seedSpends, now).tone, 'low');
  assert.equal(categoryState(groceries, seedSpends, now).left, 900);
  assert.equal(cumulative(seedCategories, seedSpends, now).at(-1), 13310);
  // Rent has no budget, so neither the chart nor the amount left may count it.
  const rent: Spend = { id: 'rent', at: '2026-12-03T09:00:00', merchant: 'Ramesh', amount: 12000, categoryId: 'home', source: 'sms' };
  assert.equal(cumulative(seedCategories, [...seedSpends, rent], now).at(-1), monthState(seedCategories, [...seedSpends, rent], now).spent);
});

test('the biryani decision card: 2.2 hours, 340 left, 68 a day, 2 days closer', () => {
  const v = weigh(500, food, seedSpends, seedProfile, seedGoal, seedSkips, now);
  assert.equal(oneDecimal(v.hours), '2.2');
  assert.deepEqual([v.before.perDay, v.after.left, v.after.perDay, v.daysCloser], [140, 340, 68, 2]);
});

test('going over budget reports the overshoot and never a negative daily amount', () => {
  const v = weigh(1000, food, seedSpends, seedProfile, seedGoal, seedSkips, now);
  assert.deepEqual([v.after.overBy, v.after.perDay], [160, 0]);
});

test('skipping moves the goal by exactly the skipped amount', () => {
  const before = goalState(seedGoal, seedSkips, now);
  const after = goalState(seedGoal, [...seedSkips, { id: 'x', at: DEMO_NOW, item: 'Biryani', amount: 500, categoryId: 'food' }], now);
  assert.deepEqual([before.saved, after.saved, after.left, after.daysLeft], [9250, 9750, 12750, 51]);
  assert.equal(before.daysLeft - after.daysLeft, 2);
});

test('the last day of the month still divides by a real day', () => {
  const last = new Date('2026-12-31T20:00:00');
  const v = weigh(100, food, seedSpends, seedProfile, seedGoal, seedSkips, last);
  assert.deepEqual([v.before.daysToGo, v.before.perDay, v.after.perDay], [1, 840, 740]);
});

const spend = (p: Partial<Spend>): Spend => ({
  id: Math.random().toString(36), at: '2026-12-25T11:30:00', merchant: 'Ratna Stores', amount: 310, categoryId: 'groceries', source: 'sms', ...p,
});

test('one payment seen by SMS and in a statement is counted once', () => {
  const byRef = mergeSpends([spend({ ref: '6360' })], [spend({ ref: '6360', source: 'statement', merchant: 'UPI/RATNA' })]);
  const byShape = mergeSpends([spend({})], [spend({ source: 'statement', merchant: 'RATNA STORES PUNE' })]);
  assert.deepEqual([byRef.ledger.length, byShape.ledger.length], [1, 1]);
});

test('two real purchases of the same amount are both kept', () => {
  assert.equal(mergeSpends([spend({ ref: '1' })], [spend({ ref: '2' })]).ledger.length, 2);
  assert.equal(mergeSpends([spend({})], [spend({ at: '2026-12-26T11:30:00' })]).ledger.length, 2);
  const pair = [spend({ source: 'statement' }), spend({ source: 'statement' })];
  assert.equal(mergeSpends([spend({})], pair).ledger.length, 2);
});

test('money is grouped the Indian way', () => {
  assert.deepEqual([0, 840, 4190, 100000, 12345678, -160].map(rupees), ['₹0', '₹840', '₹4,190', '₹1,00,000', '₹1,23,45,678', '-₹160']);
});

test('answers come from the ledger', () => {
  const l = { categories: seedCategories, spends: seedSpends, skips: seedSkips, goal: seedGoal };
  assert.equal(answer({ kind: 'category_left', categoryId: 'food' }, l, now).headline, '₹840');
  assert.match(answer({ kind: 'top_category' }, l, now).text, /Food is 36%.*₹4,100/);
  assert.equal(answer({ kind: 'goal' }, l, now).headline, '₹13,250');
});

test('the amount beside the camera is short and never more than what is left', () => {
  assert.deepEqual([0, 840, 9999, 10000, 12590, 99999, 125900].map(shortRupees), ['₹0', '₹840', '₹9,999', '₹10k', '₹12.5k', '₹99.9k', '₹1.2L']);
});

test('a purchase fits only when the coming days keep at least as much', () => {
  const at = (n: number) => weigh(n, food, seedSpends, seedProfile, seedGoal, seedSkips, now);
  assert.deepEqual([at(140).fits, at(141).fits], [true, false]);
  assert.ok(at(140).after.perDay >= at(140).before.perDay);
  assert.ok(at(141).after.left / 5 < at(141).before.left / 6);
});

test('skipping never brings a goal closer than it has left to go, or than the budget can really give', () => {
  const goal = goalState(seedGoal, seedSkips, now);
  for (const n of [60, 450, 500, 1200, goal.left - 1, goal.left, 100_000]) {
    const v = weigh(n, food, seedSpends, seedProfile, seedGoal, seedSkips, now);
    const after = goalState(seedGoal, [...seedSkips, { id: 'x', at: now.toISOString(), item: 'x', amount: Math.min(n, 840), categoryId: 'food' }], now);
    assert.equal(v.daysCloser, goal.daysLeft - after.daysLeft, `${n}`);
    assert.equal(v.completesGoal, after.left === 0, `${n}`);
  }
});

test('today’s share is set in the morning, and spending today uses it up', () => {
  const lunch = (amount: number): Spend => ({ id: 'l', at: '2026-12-26T13:00:00', merchant: 'Lunch', amount, categoryId: 'food', source: 'voice' });
  assert.deepEqual(todayState(food, seedSpends, now), { share: 140, spent: 0, left: 140 });
  assert.deepEqual(todayState(food, [...seedSpends, lunch(60)], now), { share: 140, spent: 60, left: 80 });
  assert.deepEqual(todayState(food, [...seedSpends, lunch(400)], now).left, 0);
  // A second small order must not be waved through because the first one lowered the average.
  assert.equal(weigh(81, food, [...seedSpends, lunch(60)], seedProfile, seedGoal, seedSkips, now).fits, false);
});

test('a receipt replay counts once, even after the receipt was matched to a bank row', () => {
  const receipt = spend({ id: 'receipt', source: 'receipt' });
  assert.equal(mergeSpends([receipt], [receipt]).ledger.length, 1);
  const first = mergeSpends([spend({ ref: 'a' })], [receipt]);
  assert.equal(mergeSpends(first.ledger, [{ ...receipt, merchant: 'Different OCR' }]).ledger.length, 1);
});

test('a reference found on a statement survives a later message with a different name', () => {
  const receipt = spend({ source: 'receipt' });
  const statement = spend({ source: 'statement', ref: 'a' });
  const first = mergeSpends([receipt], [statement]);
  assert.equal(first.ledger[0].ref, 'a');
  assert.equal(receipt.ref, undefined);
  assert.equal(mergeSpends(first.ledger, [spend({ ref: 'a', merchant: 'Other' })]).ledger.length, 1);
});

test('a later planned day uses its reservation instead of another daily share', () => {
  const dinner = spend({ source: 'plan', categoryId: food.id, at: '2026-12-31T18:00:00', amount: 1200 });
  const more = { ...food, limit: food.limit + 1060 };
  const rows = [...seedSpends, dinner];
  const m = categoryState(more, rows, now);
  assert.deepEqual([m.left, m.daysToGo, m.perDay, todayState(more, rows, now).share], [700, 6, 140, 140]);
  const second = { ...dinner, id: 'other', amount: 100 };
  assert.equal(categoryState(more, [...rows, second], now).perDay, 120);
  assert.equal(categoryState(more, [...rows, { ...second, at: '2027-01-01T18:00:00' }], now).perDay, 140);
});

test('an unfilled reservation never appears as historical spending', () => {
  const plan = spend({ source: 'plan', categoryId: food.id, at: '2026-12-03T18:00:00', amount: 900 });
  assert.deepEqual(cumulative([food], [plan], now), cumulative([food], [], now));
});

test('identical document rows without server ids keep their multiplicity on replay', () => {
  const row = spend({ source: 'receipt', id: undefined });
  const first = mergeSpends([], [row, row]);
  assert.equal(first.added.length, 2);
  assert.equal(new Set(first.added.map((s) => s.id)).size, 2);
  assert.equal(mergeSpends(first.ledger, [row, row]).added.length, 0);
});

test('a short name matches as a whole word, so an imported cab ride is counted once', () => {
  const at = '2026-12-23T19:10:00';
  const row = (id: string, merchant: string, source: Spend['source'], when = at): Spend => ({ id, merchant, source, at: when, amount: 259, categoryId: 'travel' });
  const statement = (merchant: string) => mergeSpends([row('a', 'Cab', 'sms')], [row('b', merchant, 'statement', '2026-12-23')]).duplicates.length;
  assert.equal(statement('Uber Cab'), 1);
  assert.equal(statement('Cabbage house'), 0);
});

test('a payment is what they told us about in the same visit only when the amount and the budget agree', () => {
  const told = spend({ id: 'told', source: 'moment', merchant: 'Chicken biryani', amount: 500, categoryId: 'food' });
  const paid = spend({ id: 'paid', merchant: 'Swiggy', amount: 500, categoryId: 'food' });
  assert.equal(toldFor(paid, [told])?.id, 'told');
  for (const other of [{ amount: 480 }, { categoryId: 'shopping' }, { source: 'sms' as const }, { matchedIds: ['sms:earlier'] }]) assert.equal(toldFor(paid, [{ ...told, ...other }]), undefined);
});

test('what we say to save each month adds up to the goal by its date', () => {
  // [target, days, payments]: a year and a few days is still said as twelve months.
  for (const [target, planDays, times] of [[22500, 90, 3], [90000, 365, 12], [90000, 368, 12], [22500, 60, 2], [40000, 180, 6]])
    assert.ok(monthlyPlan({ target, planDays }) * times >= target, `${target} in ${planDays} days`);
  assert.equal(monthlyPlan({ target: 22500, planDays: 90 }), 7500);
  assert.equal(monthlyPlan({ target: 90000, planDays: 368 }), 7500);
  assert.equal(monthlyPlan({ target: 5000, planDays: 10 }), 5000);
  assert.equal(monthlyPlan({ target: 0, planDays: 90 }), 0);
});

test('the bank time, card, reference and item survive a statement in any position', () => {
  const text = spend({ id: 'sms-1-row-a', account: 'Axis card', card: true, ref: '123', item: 'Backpack' });
  const mail = spend({ id: 'mail-a', merchant: 'Ratna Stores Ltd', at: '2026-12-25T14:30:00', account: 'Axis 12', card: true });
  const line = spend({ source: 'statement', at: '2026-12-25', ref: '123' });
  for (const order of [[text, mail, line], [line, text, mail], [line, mail, text], [mail, text, line], [mail, line, text], [text, line, mail]]) {
    const rows = mergeSpends([], [...order, ...order]).ledger;
    assert.equal(rows.length, 1);
    const [s] = rows;
    assert.deepEqual([s.at, s.merchant, s.ref, s.card, s.account, s.item], [text.at, text.merchant, '123', true, 'Axis 12', 'Backpack']);
  }
});

test('two people or two messages from the same mailbox do not become one by price alone', () => {
  const a = spend({ id: 'mail-a', account: 'Axis', merchant: 'Meera Demo' });
  const b = spend({ id: 'sms-1-row-b', account: 'Axis', merchant: 'Kavya Demo' });
  const rows = mergeSpends([a], [b]).ledger;
  assert.equal(rows.length, 2);
  assert.equal(rows[1].possibleDuplicateOf, a.id);
  assert.equal(mergeSpends([a], [{ ...a, id: 'mail-b' }]).ledger.length, 2);
  assert.equal(mergeSpends([a], [{ ...a, source: 'statement', account: 'SBI' }]).ledger.length, 2);
});

test('a reused reference for another amount cannot steal either replay', () => {
  const a = spend({ ref: '456' });
  const b = spend({ source: 'statement', ref: '456', amount: 400 });
  assert.equal(mergeSpends([], [a, b, a, b]).ledger.length, 2);
});

test('the same fare from UPI Lite and a bank account pays for two trips', () => {
  const ride = spend({ merchant: 'City Metro', account: 'Axis', amount: 43 });
  const lite = spend({ source: 'upi_lite', merchant: ride.merchant, amount: 43, at: '2026-12-25T17:00:00' });
  assert.equal(mergeSpends([ride], [lite]).ledger.length, 2);
  assert.equal(mergeSpends([lite], [ride]).ledger.length, 2);
});

test('two equally close candidates leave a question, and a name learned only from mail stays private', () => {
  const text = spend({ id: 'a-row-1', account: 'SBI', ref: '1' });
  const other = { ...text, id: 'a-row-2', ref: '2' };
  const email = spend({ id: 'mail-b', account: 'SBI' });
  const rows = mergeSpends([text, other], [email]).ledger;
  assert.equal(rows.length, 3);
  assert.ok(rows[2].possibleDuplicateOf);
  const unnamed = { ...text, merchant: 'Unknown payee' };
  const richer = { ...email, ref: text.ref };
  const merged = mergeSpends([unnamed], [richer]).ledger;
  assert.equal(merged[0].merchant, richer.merchant);
  assert.equal(onlyMail(merged[0]), false);
});

test('an email can supply a missing payee on the same bank debit, within an hour only', () => {
  const text = spend({ id: 'sms-1-row-a', account: 'Union Bank', merchant: 'Unknown payee', ref: '123' });
  const mail = spend({ id: 'mail-b', account: 'Union Bank', merchant: 'Uber', at: '2026-12-25T12:15:00' });
  for (const pair of [[text, mail], [mail, text]]) {
    const rows = mergeSpends([], pair).ledger;
    assert.deepEqual(rows.map((s) => [s.merchant, s.ref]), [['Uber', '123']]);
  }
  for (const other of [{ account: 'Axis' }, { ref: '456' }, { at: '2026-12-25T16:00:00' }]) {
    assert.equal(mergeSpends([text], [{ ...mail, ...other }]).ledger.length, 2);
  }
});

test('the trading name wins over the company, only with a matching bank, sum and time', () => {
  for (const [owner, shop] of [['Trent Limited', 'Zudio'], ['Reliance Retail Limited', 'Reliance Smart'], ['Devyani International', 'KFC'], ['Jubilant Foodworks Ltd', 'Domino’s']]) {
    const text = spend({ id: 'sms-1-row-t', merchant: owner, account: 'SBI Card 12' });
    const email = spend({ id: 'mail-x', merchant: shop, account: text.account, at: '2026-12-25T11:32:00' });
    for (const pair of [[text, email], [email, text]]) {
      assert.deepEqual(mergeSpends([], pair).ledger.map((s) => s.merchant), [shop]);
    }
    for (const different of [{ account: 'SBI Card 23' }, { amount: 311 }, { at: '2026-12-25T15:00:00' }]) {
      assert.equal(mergeSpends([text], [{ ...email, ...different }]).ledger.length, 2);
    }
  }
  const person = spend({ id: 'sms-2-row-t', account: 'SBI', merchant: 'Devyani Joshi' });
  assert.equal(mergeSpends([person], [{ ...person, id: 'mail-y', merchant: 'KFC' }]).ledger.length, 2);
});

test('rent told by an email at once and a text hours later is paid once, and two teas a day stay two', () => {
  const rent = spend({ id: 'mail-r', merchant: 'Kamala Devi', account: 'Kotak', amount: 14000, at: '2026-12-05T10:15:00' });
  const text = { ...rent, id: 'sms-9-row-r', merchant: 'KAMALA DEVI', ref: '661', at: '2026-12-05T15:21:00' };
  for (const pair of [[rent, text], [text, rent]]) assert.equal(mergeSpends([], pair).ledger.length, 1);
  for (const other of [{ amount: 20 }, { merchant: 'Suresh Patil' }, { account: 'Axis' }, { at: '2026-12-06T09:00:00' }]) {
    const [a, b] = other.amount ? [{ ...rent, ...other }, { ...text, ...other }] : [rent, { ...text, ...other }];
    assert.equal(mergeSpends([a], [b]).ledger.length, 2, JSON.stringify(other));
  }
});

test('a goal arrives on the day its plan ends, though what is saved is said in whole rupees', () => {
  const goal = { name: 'Headphones', target: 6000, startedOn: '2026-12-01', planDays: 180 };
  const g = goalState(goal, [], new Date('2026-12-26T22:00:00'));
  assert.deepEqual([g.saved, g.daysLeft, g.arrivesOn.toDateString()], [833, 155, 'Sun May 30 2027']);
});
