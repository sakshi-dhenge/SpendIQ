import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkScreen } from '../../app/src/services/screenRead.ts';
import { screens } from '../evals/screens.ts';
import { CATEGORIES as budgets } from '../evals/cases.ts';
import { lastScreen, modelAsk } from '../src/screens.ts';
import { CATEGORIES, liveApp, makeApp, post, reply } from './helpers.ts';

const chat = '/v2/chat/completions';
const call = (name: string, args: object) => ({ function: { name, arguments: JSON.stringify(args) } });
const answer = (...tool_calls: ReturnType<typeof call>[]) => reply({ choices: [{ message: { tool_calls } }] });
const food = { period: 'this_month', category: 'Food' };
const total = { as: 'total', of: { period: 'this_month', budget: 'food' } };

test('one model call plans a comparison, a breakdown and a list without sending ids or payment data', async () => {
  const last = { looks: [
    { ...total, of: { ...total.of, budget: 'cat-7f3a', without: ['Swiggy'] } },
    { as: 'route', route: { kind: 'category_left', categoryId: 'cat-7f3a' } },
  ] };
  const filters = { ...food, category: 'Gifts', without: ['Swiggy'], above: 500 };
  const live = liveApp({ [chat]: answer(call('compare_spending', filters), call('split_spending', { ...filters, by: 'place' }),
    call('list_payments', { ...filters, order: 'largest' })) });
  const text = 'Why more than last month above five hundred? By shop and the biggest payments too';
  const result = await (await post(live.app, '/v1/ask', { text, last: JSON.stringify(last) })).json();
  const of = { period: 'this_month', budget: 'cat-7f3a', without: ['Swiggy'], above: 500 };
  assert.deepEqual(result.screen.looks, [
    { as: 'versus', of, than: 'last_month' }, { as: 'split', of, by: 'place' }, { as: 'list', of, order: 'largest' },
  ]);
  assert.deepEqual(checkScreen(result.screen, text, CATEGORIES, lastScreen(JSON.stringify(last), CATEGORIES)), result.screen);
  assert.equal(live.sent.length, 1);
  const request = await live.sent[0].json();
  assert.ok(!JSON.stringify(request).includes('cat-7f3a'));
  const context = JSON.parse(request.messages[1].content);
  assert.equal(context.heard, text);
  assert.equal(context.last.looks[0].of.budget, 'Gifts');
  assert.equal(context.last.looks[1].route.categoryId, 'Gifts');
});

test('invalid last is rejected before billing or transcription, including extra nested fields', async () => {
  const live = liveApp({});
  const bad = [[], Array(4).fill(total), [{ ...total, amount: 100 }], [{ ...total, of: { ...total.of, budget: 'missing' } }],
    [{ ...total, of: { ...total.of, above: -3 } }], [{ ...total, of: { ...total.of, names: ['₹100'] } }],
    [{ as: 'split', of: total.of, by: 'card' }], [{ as: 'route', route: { kind: 'goal', extra: 'unrelated' } }],
    [{ as: 'route', route: { kind: 'move', amount: 5, from: 'food', to: 'food' } }]];
  for (const last of ['{', ...bad.map(looks => JSON.stringify({ looks }))]) {
    const res = await post(live.app, '/v1/ask', { text: 'And yesterday?', last });
    assert.equal(res.status, 422, last);
  }
  assert.equal(live.sent.length, 0);
});

test('shop names are whole words, thresholds are prices, and an unknown filter cannot widen a total', () => {
  const plan = (text: string, args: object) => modelAsk([call('show_spent', { ...food, ...args })], text, CATEGORIES);
  assert.deepEqual(plan('Uber and Ola without Zomato over ₹500', { names: ['Uber', 'Ola'], without: ['Zomato'], above: 500 })?.screen.looks,
    [{ as: 'total', of: { ...total.of, names: ['Uber', 'Ola'], without: ['Zomato'], above: 500 } }]);
  for (const args of [{ names: ['Ola'] }, { without: ['Uber'] }, { above: 25 }, { above: 900 }, { category: 'Rent' }, { order: 'latest' }]) {
    assert.equal(plan('Cola on 25 December', args), undefined);
  }
  assert.equal(plan('in the last 7 days', { above: 7 }), undefined);
  assert.equal(plan('on the 28th', { above: 28 }), undefined);
  assert.equal(plan('Food this month on 25 December', { above: 25 }), undefined);
  assert.equal(plan('Payments on 2026-12-25', { above: 2026 }), undefined);
});

test('a failed model is not retried and returns the same screen as mock mode', async () => {
  const live = liveApp({ [chat]: reply({}, 503) });
  const fields = { text: 'Aur pichhle mahine se zyada kyun?', last: JSON.stringify({ looks: [total] }) };
  const ask = async (app: ReturnType<typeof makeApp>) => (await post(app, '/v1/ask', fields)).json();
  const offline = await ask(makeApp());
  assert.deepEqual(offline.screen.looks, [{ as: 'versus', of: total.of, than: 'last_month' }]);
  assert.deepEqual(await ask(live.app), offline);
  assert.equal(live.sent.length, 1);
});

test('every evaluation screen and follow-up is a valid API input', () => {
  assert.ok(screens.length >= 40);
  for (const { screen, last } of screens) {
    for (const value of [screen, last]) if (value) assert.deepEqual(lastScreen(JSON.stringify(value), budgets), value);
  }
});

test('a Food follow-up draws the two months to the same day on the phone alone', async () => {
  const { draw } = await import('../../app/src/core/screen.ts');
  const { DEMO_NOW, seedSpends, seedCategories, seedGoal } = await import('../../app/src/core/seed.ts');
  const { earlierSpends } = await import('../../app/src/core/seedEarlier.ts');
  const last = { looks: [total] };
  const text = 'Aur pichhle mahine se zyada kyun?';
  const live = liveApp({ [chat]: answer(call('compare_spending', food)) });
  const { screen } = await (await post(live.app, '/v1/ask', { text, last: JSON.stringify(last) })).json();
  const ledger = { categories: seedCategories, goal: seedGoal, spends: [...earlierSpends, ...seedSpends], skips: [] };
  const checked = checkScreen(screen, text, CATEGORIES, lastScreen(JSON.stringify(last), CATEGORIES), new Date(DEMO_NOW));
  assert.ok(checked);
  const result = draw(checked.looks[0], ledger, new Date(DEMO_NOW));
  assert.ok(result?.as === 'versus' && result.whole);
  assert.deepEqual([result.till, result.now, result.before, result.now - result.before], [26, 5160, 4330, 830]);
  const delivery = result.movers.filter(m => m.kind === 'food_app');
  assert.equal(delivery.reduce((n, m) => n + m.now - m.before, 0), -49);
});
