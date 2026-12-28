import assert from 'node:assert/strict';
import { NAME } from '../src/prompts.ts';
import { test } from 'node:test';
import type { Question } from '../../app/src/ai/wire.ts';
import { newNames } from '../../app/src/ai/names.ts';
import { briefFor, closerFor, mask, questionFor, rowsFor } from '../../app/src/ai/outbound.ts';
import { checkScreen } from '../../app/src/services/screenRead.ts';
import { brief, open, sample, sentences } from '../evals/conversation.ts';
import { screens } from '../evals/screens.ts';
import { readReply } from '../src/conversation.ts';
import { readCloser, readQuestion } from '../src/wire.ts';
import { liveApp, makeApp, reply } from './helpers.ts';

const chat = '/v2/chat/completions';
const answer = (value: unknown) => reply({ choices: [{ message: { content: JSON.stringify(value) } }] });
const total = { as: 'total', of: { period: 'this_month', budget: 'food' } } as const;
const question: Question = { heard: 'How much on food?', brief, lang: 'en-IN' };
const ask = (app: ReturnType<typeof makeApp>, value: unknown, path = '/v1/converse') =>
  app.request(path, { method: 'POST', body: JSON.stringify(value), headers: { 'content-type': 'application/json' } });

test('one call plans a screen, explains it and carries several checked facts', async () => {
  const heard = 'Food pe kitna? Flatmates ke saath rent split hota hai, ghar par das hazaar jaata hai. February mein Goa, baees hazaar chahiye. Aur gym mat chhedna.';
  const told = [
    { key: 'bill', subject: 'family', value: { amount: 10000 } },
    { key: 'goal', value: { name: 'Goa', amount: 22000, by: '2027-02-28' } },
    { key: 'worth', subject: 'gym', value: 'yes' },
  ];
  const say = '{p4} pe is baar {p4.now} gaye, pichhli baar yahan kharcha nahi tha.';
  const live = liveApp({ [chat]: answer({ looks: [total], say, told: [...told, { key: 'pay', value: 12000 }] }) });
  const res = await ask(live.app, { ...question, heard, lang: 'hi-IN' });
  assert.deepEqual(await res.json(), { by: 'sarvam', screen: { looks: [total] }, say, told });
  assert.equal(live.sent.length, 1);
  const sent = await live.sent[0].json();
  assert.deepEqual([sent.model, sent.reasoning_effort, sent.response_format.type], ['sarvam-105b', null, 'json_object']);
  const [fixed, data] = sent.messages;
  assert.ok(!fixed.content.includes(heard));
  assert.equal(sent.max_tokens, 500);
  assert.ok(data.content.startsWith('today 2026-12-26\nknows '));
  assert.ok(data.content.includes('\nb1 food Food 6000 5160 840 4330'));
  assert.ok(data.content.endsWith('last null\nhi-IN ' + JSON.stringify(heard)));
});

test('only the two optional blocks change, and masked turns follow the month in order', async () => {
  const last = { looks: [total] };
  const before = [{ heard: 'what changed?', say: '{p1} rose.' }, { heard: 'why?' }];
  const live = liveApp({ [chat]: answer({ say: 'I can check.' }) });
  const prompts = async (fields: object) => {
    const res = await ask(live.app, { ...question, ...fields });
    assert.equal(res.status, 200);
    const sent = await live.sent.at(-1)!.json();
    return sent.messages.map((x: { content: string }) => x.content) as string[];
  };
  const [fixed] = await prompts({});
  const [follow] = await prompts({ last });
  const [amount] = await prompts({ heard: 'Shoes for three thousand?' });
  const [both, data] = await prompts({ heard: 'What about 500?', last, before, brief: { ...brief, goal: { ...brief.goal, name: 'Goa' } } });
  assert.ok(fixed.startsWith('# Persona\nYou are ' + NAME + ','));
  assert.doesNotMatch(fixed, /# This is a follow-up|# They said an amount/);
  assert.ok(follow.startsWith(fixed + '\n\n# This is a follow-up'));
  assert.ok(amount.startsWith(fixed + '\n\n# They said an amount'));
  assert.equal(both, follow + amount.slice(fixed.length));
  const headers = data.split('\n').map(line => line.split(' ')[0]);
  assert.deepEqual(headers, ['today', 'knows', 'knows', 'goal', 'month', 'month', 'month', 'b1', 'b2', 'b3', 'b4',
    'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'before', 'before', 'last', 'en-IN']);
  assert.ok(data.includes('goal Goa 22000 14000 2027-02-28') && data.includes('before ' + JSON.stringify(before[0])));
  const [, incomplete] = await prompts({ brief: { ...brief, months: brief.months.slice(1) } });
  assert.ok(incomplete.includes('b1 food Food 6000 5160 840 -\n'));
  assert.ok(incomplete.includes('p4 Cafe eating_out food 1700 8 - -\n'));
  assert.ok(data.includes('p4 Cafe eating_out food 1700 8 0 0\n'));
});

test('standalone replies use the shared words rule and only slots backed by this brief', () => {
  const q = { ...question, brief: { ...brief, goal: { ...brief.goal!, name: 'Goa' } } };
  for (const say of ['One step at a time. What would you like to check?', 'Aapke saath hoon.',
    'Of {b1.spent} spent, {p2.now} went to {p2} across {p2.times} payments.', 'You need {goal.left} more for {goal}.']) {
    assert.equal(readReply({ say }, q)?.say, say);
  }
  assert.equal(readReply({ say: 'For {goal}.' }, question), undefined);
  assert.equal(readReply({ say: 'Left for {goal.left}.' }, { ...q, brief: { ...brief, goal: undefined } }), undefined);
  assert.equal(readReply({ say: 'It was {p2.last}.' }, { ...q, brief: { ...brief, months: [] } }), undefined);
  assert.equal(readReply({ say: 'Not {total}.' }, q), undefined);
  assert.equal(readReply({ say: 'A. B. C.' }, q), undefined);
});

test('asking what the app remembers opens the about screen', () => {
  const looks = [{ as: 'route', route: { kind: 'about' } }];
  assert.deepEqual(readReply({ looks }, { ...question, heard: 'What do you know about me?' })?.screen, { looks });
});

test('a change keeps the previous stretch and a second change can clear it', () => {
  const span = { from: '2026-12-05', to: '2026-12-10' };
  const of = { ...total.of, span, names: ['Swiggy'] };
  const last = { looks: [{ ...total, of }] };
  const change = (heard: string, edit: object) => readReply({ looks: [{ as: 'total', edit }] }, { ...question, heard, last })?.screen;
  assert.deepEqual(change('And only at night?', { time: 'night' }), { looks: [{ ...total, of: { ...of, time: 'night' } }] });
  assert.deepEqual(change('How about travel?', { budget: 'travel' }), { looks: [{ ...total, of: { ...total.of, span, budget: 'travel' } }] });
  assert.deepEqual(change('And yesterday?', { period: 'yesterday', names: null }), { looks: [{ ...total, of: { period: 'yesterday', budget: 'food' } }] });
  assert.equal(change('And yesterday?', { bogus: null }), undefined);
});

test('a bad name, threshold or nested comparison rejects the whole screen', () => {
  const plan = (heard: string, args: object) => readReply({ looks: [total, { ...total, of: { ...total.of, ...args } }] }, { ...question, heard });
  assert.ok(plan('Uber and Ola without Zomato over ₹500', { names: ['Uber', 'Ola'], without: ['Zomato'], above: 500 }));
  for (const args of [{ names: ['Dunzo'] }, { without: ['Dunzo'] }, { above: 25 }, { above: 900 }, { budget: 'rent' }, { order: 'latest' }]) {
    assert.equal(plan('Cola on 25 December', args), undefined);
  }
  assert.equal(plan('in the last 7 days', { above: 7 }), undefined);
  assert.equal(plan('on the 28th', { above: 28 }), undefined);
  assert.equal(plan('Food this month on 25 December', { above: 25 }), undefined);
  assert.equal(plan('Payments on 2026-12-25', { above: 2026 }), undefined);
  const compare = { as: 'versus', of: { ...total.of, days: 'weekdays' }, than: { ...total.of, days: 'weekends' }, show: 'times' };
  const q = { ...question, heard: 'How often did I buy food on weekdays versus weekends?' };
  assert.deepEqual(readReply({ looks: [compare] }, q)?.screen, { looks: [compare] });
  assert.equal(readReply({ looks: [{ ...compare, than: { ...compare.than, names: ['Dunzo'] } }] }, q), undefined);
  assert.equal(readReply({ looks: [{ ...compare, than: compare.of }] }, q), undefined);
  const month = { ...total.of, span: { from: '2026-10-01', to: '2026-10-31' } };
  const pair = { as: 'versus', of: total.of, than: month };
  assert.deepEqual(readReply({ looks: [pair] }, { ...q, heard: 'Compare food in December and October' })?.screen, { looks: [pair] });
  assert.equal(plan('How much on food?', { names: ['food'] }), undefined);
  for (const look of [total, { as: 'split', by: 'weekday', of: total.of }]) {
    const count = { ...look, show: 'times' };
    assert.deepEqual(readReply({ looks: [count] }, q)?.screen, { looks: [count] });
  }
});

test('a model cannot invent a price, day, purchase or refused move', () => {
  const action = (heard: string, route: object) => readReply({ looks: [{ as: 'route', route }] }, { ...question, heard });
  const paid = { kind: 'log', amount: 60, item: 'auto', categoryId: 'travel' };
  assert.ok(action('auto ke 60 diye', paid));
  assert.equal(action('auto ke 60 diye', { ...paid, yesterday: true }), undefined);
  assert.equal(action('auto ke 600 diye', paid), undefined);
  assert.equal(action('can I take an auto for 60?', paid), undefined);
  assert.equal(action('don’t move 60 from food to travel', { kind: 'move', from: 'food', to: 'travel', amount: 60 }), undefined);
  assert.equal(action('Dinner on the 28th', { kind: 'plan', amount: 28 }), undefined);
});

test('invalid prose drops only the sentence, including unknown or misplaced slots and number words', () => {
  for (const say of ['{p1} cost 49', '{p1} was ₹६', '{p1} was five hundred', '{p1} पर पचास', '{p1} ला पाचशे',
    'Only {b8.left} left.', '{p1.now} is {{total}}', 'At {p1.unknown}', 'By {before}', 'At {top}',
    'You are irresponsible at {p1}.', 'At {p8.now}', 'Before {p4.last}', 'No slots.', '{total}', 'Only {p1}. Again.', 'Too long '.repeat(30) + '{total}', 5]) {
    assert.deepEqual(readReply({ say, looks: [total] }, question), { by: 'sarvam', screen: { looks: [total] } }, String(say));
  }
});

test('unknown fields and private strings at any depth never reach a provider or the log', async t => {
  const lines: string[] = [];
  t.mock.method(console, 'warn', (...args: unknown[]) => lines.push(args.join(' ')));
  const live = liveApp({});
  const bad = 'private-123456';
  for (const value of [
    { ...question, heard: 'private@bank' }, { ...question, heard: '१२३४५६' }, { ...question, [bad]: true },
    { ...question, brief: { ...brief, knows: [bad] } },
    { ...question, before: [{ heard: bad }] }, { ...question, before: [{ heard: 'ok', say: 'private@bank' }] },
    { ...question, before: [{ heard: 'ok', [bad]: 'ok' }] }, { ...question, before: Array(3).fill({ heard: 'ok' }) },
    { ...question, brief: { ...brief, goal: { ...brief.goal, name: bad } } },
    { ...question, brief: { ...brief, goal: { ...brief.goal, [bad]: true } } },
    { ...question, brief: { ...brief, places: [{ ...brief.places[0], who: bad }] } },
    { ...question, last: { looks: [{ as: 'route', route: { kind: 'plan', amount: 100, item: bad } }] } },
    { ...question, last: { looks: [{ as: 'picked', ids: [bad], title: 'test' }] } },
    { ...question, last: { looks: [{ ...total, of: { ...total.of, [bad]: true } }] } },
  ]) assert.equal((await ask(live.app, value)).status, 422);
  for (const row of [{ new: false }, { who: bad }, { budget: 'private@bank' }, { [bad]: true }]) {
    assert.equal((await ask(live.app, { ...sample, rows: [{ ...sample.rows[0], ...row }] }, '/v1/closer')).status, 422);
  }
  assert.equal(live.sent.length, 0);
  assert.equal(lines.length, 18);
  assert.ok(lines.every(s => /^[a-zA-Z]+$/.test(s)));
});

test('closer takes at most 150 rows and can only pick distinct supplied numbers', async () => {
  const closer = { period: 'this_month' };
  assert.deepEqual(readReply({ closer }, question), { by: 'sarvam', closer });
  const rows = Array.from({ length: 150 }, (_, n) => ({ ...sample.rows[0], n, ...(n === 0 && { new: true as const }) }));
  const valid = { rows: [0, 149], title: 'Cab rides' };
  const live = liveApp({ [chat]: [
    answer({ ...valid, say: 'At {p1}' }), answer({ ...valid, rows: [150] }), answer({ ...valid, rows: [1, 1] }),
    answer({ ...valid, say: 'The largest was {top.amount} at {top}.' }),
  ] });
  const send = (items = rows) => ask(live.app, { ...sample, rows: items }, '/v1/closer');
  assert.equal((await send([...rows, { ...rows[0], n: 150 }])).status, 422);
  assert.equal((await send([rows[0], rows[0]])).status, 422);
  assert.equal(live.sent.length, 0);
  assert.deepEqual(await (await send()).json(), valid);
  assert.equal((await send()).status, 502);
  assert.equal((await send()).status, 502);
  assert.deepEqual(await (await send()).json(), { ...valid, say: 'The largest was {top.amount} at {top}.' });
  assert.equal(live.sent.length, 4);
  const sent = await live.sent[0].json();
  assert.equal(sent.max_tokens, 1400);
  assert.ok(sent.messages[0].content.startsWith('# Persona\nYou are ' + NAME + ','));
  assert.ok(sent.messages[1].content.startsWith('0 2026-12-22 - Uber cab - 300 new\n1 2026-12-22 - Uber cab - 300\n'));
});

test('a new phone without any budgets can fall back safely', async () => {
  const q = { ...question, heard: 'chai 20', brief: { today: brief.today, budgets: [], places: [], months: [], knows: [] } };
  const live = liveApp({ [chat]: answer({ looks: [{ as: 'route', route: { kind: 'log', amount: 20 } }] }) });
  assert.deepEqual(await (await ask(live.app, q)).json(), { by: 'phone' });
});

test('a failed model is not retried and returns the same screen as mock mode', async () => {
  const live = liveApp({ [chat]: reply({}, 503) });
  const fields = { ...question, heard: 'Aur pichhle mahine se zyada kyun?', last: { looks: [total] } };
  const offline = await (await ask(makeApp(), fields)).json();
  assert.deepEqual(offline.screen.looks, [{ as: 'versus', of: total.of, than: 'last_month' }]);
  assert.deepEqual(await (await ask(live.app, fields)).json(), offline);
  assert.equal(live.sent.length, 1);
});

test('a stalled conversation falls back after sixteen seconds without another model call', async t => {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  let started!: () => void;
  const pending = new Promise<void>(resolve => { started = resolve; });
  const live = liveApp({ [chat]: request => new Promise<Response>((_, reject) => {
    started();
    request.signal.addEventListener('abort', () => reject(request.signal.reason));
  }) });
  const response = ask(live.app, question);
  await pending;
  t.mock.timers.tick(16_000);
  assert.equal((await (await response).json()).by, 'phone');
  assert.equal(live.sent.length, 1);
});

test('all evaluation screens and follow-ups are valid API inputs', () => {
  assert.deepEqual([screens.length, open.length, sentences.length], [44, 15, 10]);
  for (const { screen, last, said } of screens) {
    assert.deepEqual(readReply(screen, { ...question, heard: said, last })?.screen, screen, said);
    for (const value of [screen, last]) if (value) assert.deepEqual(readQuestion({ ...question, heard: said, last: value }).last, value);
  }
});

test('all sentence probes require the right slot, language and only words', () => {
  for (const probe of sentences) {
    const slot = probe.want.split(' ').at(-1)!;
    const english = 'You have ' + slot + ' left after food.';
    const hindi = 'खाने के बाद ' + slot + ' बचा है।';
    const marathi = 'खाण्यावर खर्च करून ' + slot + ' उरले आहे.';
    const say = probe.lang === 'en-IN' ? english : probe.lang === 'hi-IN' ? hindi : marathi;
    const result = (line: string) => readReply({ say: line, looks: [total] }, { ...question, lang: probe.lang, heard: probe.said })!;
    assert.equal(probe.passes(result(say)), true, probe.said);
    assert.equal(probe.passes(result(say.replace(slot, '{p6}'))), false);
    assert.equal(probe.passes(result(probe.lang === 'en-IN' ? hindi : english)), false);
    assert.equal(probe.passes(result(say + ' 5')), false);
  }
});

test('a Food follow-up draws the two months to the same day on the phone alone', async () => {
  const { draw } = await import('../../app/src/core/screen.ts');
  const { DEMO_NOW, seedSpends, seedCategories, seedGoal } = await import('../../app/src/core/seed.ts');
  const { earlierSpends } = await import('../../app/src/core/seedEarlier.ts');
  const last = { looks: [total] };
  const text = 'Aur pichhle mahine se zyada kyun?';
  const live = liveApp({ [chat]: answer({ looks: [{ as: 'versus', edit: {}, than: 'last_month' }] }) });
  const { screen } = await (await ask(live.app, { ...question, heard: text, last })).json();
  const ledger = { categories: seedCategories, goal: seedGoal, spends: [...earlierSpends, ...seedSpends], skips: [] };
  const nowOnPhone = new Date(DEMO_NOW);
  const tags = newNames();
  const masked = mask(text, ledger.spends, tags);
  const turn = questionFor(masked, 'hi-IN', briefFor(ledger, [], nowOnPhone, tags));
  assert.deepEqual(readQuestion(turn), turn);
  const request = closerFor(masked, 'hi-IN', rowsFor(total.of, ledger, nowOnPhone, tags).rows);
  assert.ok(request.rows.length);
  assert.deepEqual(readCloser(request), request);
  const checked = checkScreen(screen, text, brief.budgets, last, new Date(DEMO_NOW));
  assert.ok(checked);
  const result = draw(checked.looks[0], ledger, new Date(DEMO_NOW));
  assert.ok(result?.as === 'versus' && result.whole);
  const [now, before] = result.slices.map(s => s.amount);
  assert.deepEqual([result.till, now, before, now - before], [26, 5160, 4330, 830]);
  const delivery = result.movers.filter(m => m.kind === 'food_app');
  assert.equal(delivery.reduce((n, m) => n + m.now - m.before, 0), -49);
});
