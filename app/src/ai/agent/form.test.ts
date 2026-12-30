import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkForm, workOut, type Form, type Told } from './form.ts';

const LIST = ['banks: HDFC Bank', 'cards: SBI Card (credit card)', 'budgets: food (Food), shopping (Shopping)', 'goals: Goa trip', 'pay: expected 2027-01-07', 'every month by itself: payee_1 (rent), Netflix', 'paid to: Swiggy, person_1'];
const check = (raw: object, heard: string, before?: Told[]) => checkForm({ meant: heard, goes_on: !!before, kind: 'fact', how: '', ...raw } as Partial<Form>, { heard, list: LIST, today: '2026-12-29', ...(before && { before }) });

test('a sum gives what arithmetic gives, and nothing for what isn’t one', () => {
  const v = new Map([['a', 1300], ['b', 550]]);
  assert.equal(workOut('a - b * 2', v), 200);
  assert.equal(workOut('(a + b) / 10', v), 185);
  assert.equal(workOut('a - c', v), undefined);
  assert.equal(workOut('a / 0', v), undefined);
});

test('an amount nobody said never gets into the working', () => {
  assert.ok(check({ parts: [{ id: 'free', get: 'free' }], sum: 'free - 900' }, 'Can I buy shoes?', undefined).wrong.some((w) => w.includes('900')));
  assert.equal(check({ kind: 'afford', parts: [{ id: 'free', get: 'free' }], suppose: { spend: 900 } }, 'Can I buy shoes?').form.suppose, undefined);
  assert.equal(check({ kind: 'afford', parts: [{ id: 'free', get: 'free' }], suppose: { spend: 900 } }, 'Can I buy shoes for ₹900?').form.suppose?.spend, 900);
});

test('what they said and the form leaves out sends it back', () => {
  const lost = check({ kind: 'plan', parts: [{ id: 'free', get: 'free' }] }, 'Plan a trip for ₹9000');
  assert.ok(lost.wrong.some((w) => w.includes('9000'))); assert.ok(lost.left.some((w) => w.includes('₹9,000')), 'and he is told that it isn’t counted');
  // The one amount in "can I" is what it costs.
  assert.equal(check({ kind: 'afford', parts: [{ id: 'free', get: 'free' }] }, 'Can I buy shoes for ₹900?').form.suppose?.spend, 900);
  assert.ok(check({ parts: [{ id: 'all', get: 'spent', when: 'this_month' }] }, 'How much went to Swiggy?').wrong.some((w) => w.includes('Swiggy')));
});

test('rupees are never added to a number that isn’t rupees', () => {
  const parts = [{ id: 'food', get: 'budget_left', of: ['food'] }, { id: 'days', get: 'days' }];
  assert.equal(check({ parts, sum: 'food / days' }, 'How much a day for food?').wrong.length, 0);
  assert.ok(check({ parts, sum: 'food - days' }, 'How much a day for food?').wrong.length);
});

test('what is free has the bills and the budgets taken off already, and a goal lies inside the bank', () => {
  assert.equal(check({ parts: [{ id: 'free', get: 'free' }, { id: 'rent', get: 'regular', of: ['rent'] }], sum: 'free - rent' }, 'What is free after rent?').form.sum, undefined);
  assert.equal(check({ parts: [{ id: 'bank', get: 'bank' }, { id: 'goa', get: 'goal_saved', of: ['Goa trip'] }], sum: 'bank + goa' }, 'Everything I have?').form.sum, undefined);
});

test('a name that is in no list is sent back, unless it is their own word', () => {
  assert.ok(check({ parts: [{ id: 'p', get: 'spent', of: ['Blinkit'] }] }, 'How much went to groceries?').wrong.some((w) => w.includes('Blinkit')));
  assert.deepEqual(check({ parts: [{ id: 'p', get: 'spent', of: ['Blinkit'] }] }, 'How much went to Blinkit?').form.parts[0].of, ['Blinkit']);
});

test('a follow-up may use what was said before it, and a new question may not', () => {
  const before: Told[] = [{ heard: 'Can I buy shoes for ₹900?', say: 'Yes.' }], raw = { kind: 'afford', parts: [{ id: 'free', get: 'free' }], suppose: { spend: 900 } };
  assert.equal(check(raw, 'And next week?', before).form.suppose?.spend, 900);
  assert.equal(check({ ...raw, goes_on: false }, 'And next week?', before).form.suppose, undefined);
});

test('a name nothing has never turns a question into one about everything', () => {
  const { form } = check({ parts: [{ id: 'p', get: 'spent', of: ['Blinkit'], when: 'this_month' }] }, 'How much went to groceries?');
  assert.deepEqual(form.parts, [{ id: 'p', get: 'unknown', about: 'Blinkit' }]);
});

test('one figure is never counted twice', () => {
  const both = check({ parts: [{ id: 'hdfc', get: 'bank', account: 'HDFC Bank' }, { id: 'all', get: 'bank' }, { id: 'rent', get: 'regular', of: ['rent'] }], sum: '(hdfc + all) / rent' }, 'How many months of rent is in HDFC and everything?');
  assert.equal(both.form.sum, '(all) / rent');
  const due = check({ parts: [{ id: 'free', get: 'free' }, { id: 'due', get: 'due' }, { id: 'least', get: 'card_minimum' }], sum: 'free - due - least' }, 'What stays after all of it?');
  assert.equal(due.form.sum, undefined);
});

test('what stands after "without" is left out of every part', () => {
  const parts = [{ id: 'a', get: 'spent', of: ['Swiggy'] }, { id: 'b', get: 'spent', of: ['shopping'] }];
  const { form, wrong } = check({ meant: 'How much more went to Swiggy than to shopping, without pizza?', parts, sum: 'a - b' }, 'and without pizza, swiggy or shopping?');
  assert.deepEqual([wrong, form.parts.map((p) => p.without)], [[], [['pizza'], ['pizza']]]);
});

test('a budget they name is what a question about spending is about, and shops nobody named go back', () => {
  const { form } = check({ kind: 'afford', parts: [{ id: 'left', get: 'free' }, { id: 'days', get: 'days' }], sum: 'left / days' }, 'How much can I spend on food each day?');
  assert.deepEqual([form.parts[0].get, form.parts[0].of], ['budget_left', ['food']]);
  const list = [...LIST.slice(0, -1), 'paid to: Swiggy, Zomato, Uber'];
  assert.ok(checkForm({ meant: 'How much went on eating out?', kind: 'fact', parts: [{ id: 'a', get: 'spent', of: ['Swiggy', 'Zomato', 'Uber'] }] } as Partial<Form>, { heard: 'How much went on eating out?', list, today: '2026-12-29' }).wrong.some((w) => w.includes('Zomato')));
});

test('a pay or a limit they suppose is an amount of theirs, and not one he told them', () => {
  const before: Told[] = [{ heard: 'What is my card bill?', say: 'It is ₹12,258.' }];
  assert.equal(check({ parts: [{ id: 'm', get: 'usual_month' }], suppose: { pay: 12258 } }, 'And if I pay it when my salary comes?', before).form.suppose, undefined);
  assert.equal(check({ kind: 'plan', parts: [{ id: 'm', get: 'usual_month' }], suppose: { pay: 30000 } }, 'Same plan if my take home goes up to 30k?', before).form.suppose?.pay, 30000);
});

test('some orders fewer keep that many times what one costs', () => {
  const four = check({ kind: 'save', parts: [{ id: 'food', get: 'spent', of: ['food'], when: 'ever', give: 'a_month' }], suppose: { skip: ['food'] } }, 'What if I skip 4 food orders a month?').form;
  assert.deepEqual([four.parts, four.sum, four.suppose], [[{ id: 'one_of_them', get: 'spent', of: ['food delivery'], when: 'ever', give: 'average' }], 'one_of_them * 4', undefined]);
  const weekly = check({ meant: 'If I cut one order a week from Swiggy and person_1, how much do I keep in 4 weeks?', kind: 'save', parts: [{ id: 'a', get: 'spent', of: ['Swiggy'], give: 'average' }], sum: 'a * 4' }, 'swiggy pe har hafte ek order kam karu toh?').form;
  assert.equal(weekly.sum, 'one_of_them * 4');
});

test('the days that cost the most are days, and not one large payment', () => {
  assert.deepEqual(check({ parts: [{ id: 'p', get: 'spent', when: 'ever', give: 'largest' }] }, 'Which days did I spend the most?').form.parts, [{ id: 'p', get: 'spent', when: 'this_month', by: 'day' }]);
});

test('a month they imagine is answered by that month, and not by what is free today', () => {
  const { form } = check({ kind: 'afford', parts: [{ id: 'free', get: 'free' }], suppose: { save: 10000, everyday: 12000 } }, 'can i save 10000 a month and still spend 12000');
  assert.deepEqual([form.parts.map((p) => p.get), form.suppose], [['usual_month'], { save: 10000, everyday: 12000 }]);
});

test('what is left after the rent is shared by the days, and not the rent alone', () => {
  const parts = [{ id: 'all', get: 'spent', when: 'this_month' }, { id: 'rent', get: 'regular', of: ['rent'] }];
  assert.equal(check({ parts, sum: 'all - rent / 26' }, 'Without rent, how much is that per day?').form.sum, '(all - rent) / 26');
});

test('a goal they want made is never money for the one they have', () => {
  const { form, wrong } = check({ kind: 'goal', parts: [{ id: 'goal', get: 'goal_target' }], suppose: { save: 60000 } }, 'Make a goal of 60000 for a bike by june 2027');
  assert.deepEqual([wrong, form.kind, form.suppose], [[], 'do', undefined]);
  assert.equal(check({ kind: 'goal', parts: [{ id: 'goal', get: 'goal_left' }], suppose: { save: 5000 } }, 'What if I put 5000 a month for goa?').form.suppose?.save, 5000);
});

test('a month that isn’t over is shared by the days so far', () => {
  assert.equal(check({ parts: [{ id: 'all', get: 'spent', when: 'this_month' }], sum: 'all / 30' }, 'How much did I spend per day this month?').form.sum, 'all / days_so_far');
});

test('an amount by a day is its own target', () => {
  const { form, wrong } = check({ kind: 'save', parts: [{ id: 'target', get: 'goal_target' }, { id: 'months', get: 'months', when: '2027-06' }], sum: 'target / months', suppose: { save: 60000 } }, 'I want to save 60000 by end of June, how much a month?');
  assert.deepEqual([wrong, form.sum, form.suppose, form.parts.length], [[], '60000 / months', undefined, 1]);
});
