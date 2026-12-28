import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkArgs, tools } from '../../app/src/ai/agent/tools.ts';
import { brief } from '../evals/brief.ts';
import { sooner } from '../src/agent.ts';
import { LiveProvider } from '../src/live.ts';
import { Sarvam } from '../src/sarvam.ts';
import { readSettings } from '../src/settings.ts';
import { liveApp, makeApp, reply } from './helpers.ts';

const question = { heard: 'How much on food?', lang: 'en-IN', brief, steps: [] };
const chat = '/v2/chat/completions';
const look = { as: 'total', period: 'this_month', budget: 'food' };
const call = { id: 'c1', name: 'look', args: look };
const step = { calls: [call], results: [{ id: 'c1', text: 'Food ₹5,160' }] };
const answer = { say: 'Food has ₹840 left.', show: ['c1'] };
const ask = (app: ReturnType<typeof makeApp>, data: unknown) => app.request('/v1/agent', {
  method: 'POST', body: JSON.stringify(data), headers: { 'content-type': 'application/json' },
});
const choose = (...calls: [string, unknown][]) => reply({ choices: [{ message: {
  tool_calls: calls.map(([name, args]) => ({ function: { name, arguments: JSON.stringify(args) } })),
} }] });

test('mock lets the phone answer', async () => {
  const response = await ask(makeApp(), question);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { answer: { say: '', show: [] } });
});

test('unknown fields, private strings anywhere and unmatched results never reach the provider', async () => {
  const live = liveApp({});
  for (const fields of [
    { other: true }, { heard: '' }, { last: false }, { noticed: 'Food is nearly used up.' }, { heard: '', noticed: 'Food is nearly used up.' }, { heard: 'x@y' },
    { brief: { ...brief, pay: 5000 } }, { brief: { ...brief, knows: ['१२३४५६'] } },
    { before: [{ heard: '', say: 'a', saw: [{ id: 'c1', text: 'id 123456' }] }] },
    { steps: [step, step] }, { steps: [{ ...step, results: [] }] },
    { steps: [{ ...step, results: [{ id: 'c2', text: 'other' }] }] },
    { steps: [{ ...step, results: [{ id: 'c1', text: 'private@shop' }] }] },
    { steps: [{ ...step, calls: [{ ...call, args: { ...look, names: ['a@b'] } }] }] },
    { steps: [{ ...step, calls: [{ ...call, args: { ...look, extra: 1 } }] }] },
    { steps: [{ ...step, calls: [{ ...call, name: 'answer' }] }] },
    { steps: [{ calls: [], results: [{ id: 'answer', text: 'correct' }] }] },
  ]) {
    const res = await ask(live.app, { ...question, ...fields });
    assert.equal(res.status, 422);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    assert.doesNotMatch(await res.text(), /@|123456/);
  }
  assert.equal(live.sent.length, 0);
});

test('the same schema checks the phone, replayed calls and model choices', () => {
  assert.equal(tools.length, 7);
  for (const [name, args] of [
    ['look', { ...look, as: 'forecast' }], ['look', { ...look, show: 'average', top: 2 }],
    ['work_out', { what: 'sip', title: 'If invested', amount: 500, rate: 7, months: 36, unit: 'rupees' }],
    ['do', { what: 'tell_me', budget: 'food', amount: 3000 }],
    ['shops', { kind: 'groceries', items: [{ query: 'milk', amount: 500, unit: 'ml' }] }],
    ['answer', { ...answer, told: [{ key: 'worth', subject: 'gym', value: 'yes' }] }],
  ] as const) assert.ok(checkArgs(name, args), name);
  for (const [name, args] of [
    ['look', { ...look, top: 11 }], ['look', { ...look, count: true }], ['look', { ...look, period: 'custom', from: '2026-02-30', to: '2026-03-01' }],
    ['work_out', { what: 'sum', title: 'Each', sum: '{c1}+*3', unit: 'rupees' }],
    ['work_out', { what: 'sum', title: '4 shares', sum: '{c1}/4', unit: 'rupees' }],
    ['work_out', { what: 'sip', amount: 500, months: 36, title: 'Growth', unit: 'rupees' }],
    ['do', { what: 'move', amount: 100 }], ['web', { query: '९९९९९९' }],
    ['shops', { kind: 'food', items: [{ query: 'eggs', contact: 'a' }] }],
    ['answer', { ...answer, next: ['a', 'b', 'c', 'd'] }], ['answer', { ...answer, pick: { id: 'c1', rows: [1, 1], title: 'Two' } }],
  ] as const) assert.equal(checkArgs(name, args), false, name);
});

test('forced answer preserves the tool list, prompt prefix and masked tool history', async () => {
  const live = liveApp({ [chat]: [choose(['look', look]), choose(['answer', { ...answer, show: ['c3'] }])] });
  const data = { ...question, before: [{ heard: 'Earlier?', say: 'A little.', saw: [{ id: 'c2', text: '₹80' }] }] };
  const first = await ask(live.app, data);
  const calls = [{ ...call, id: 'c3' }];
  assert.deepEqual(await first.json(), { calls });
  const second = await ask(live.app, { ...data, last: true, steps: [
    { calls, results: [{ id: 'c3', text: '1\n2\n3\n4\n5\n6\n7\n8\n9\n10\nomitted' }] },
    { calls: [], results: [{ id: 'answer', text: 'Check the amount again.' }] },
  ] });
  assert.deepEqual(await second.json(), { answer: { ...answer, show: ['c3'] } });
  const [a, b] = await Promise.all(live.sent.map(s => s.json()));
  assert.deepEqual([a.model, a.reasoning_effort, a.tool_choice, a.parallel_tool_calls], ['sarvam-105b', null, 'required', true]);
  assert.deepEqual(b.tool_choice, { type: 'function', function: { name: 'answer' } });
  assert.equal(JSON.stringify(a.tools), JSON.stringify(b.tools));
  assert.equal(JSON.stringify(a.messages), JSON.stringify(b.messages.slice(0, 2)));
  assert.ok(a.messages[1].content.startsWith('today '));
  assert.match(a.messages[1].content, /before .*Earlier.*\nnow "How much on food\?"\nAnswer in English/);
  assert.deepEqual(b.messages[2].tool_calls[0], { type: 'function', id: 'c3', function: { name: 'look', arguments: JSON.stringify(look) } });
  assert.deepEqual(b.messages[3], { role: 'tool', tool_call_id: 'c3', content: 'c3 1\n2\n3\n4\n5\n6\n7\n8\n9\n10…' });
  assert.match(b.messages[4].content, /Check the amount again/);
});

test('a line break the model wrote straight into its JSON is read, not asked for again', async () => {
  const live = liveApp({ [chat]: reply({ choices: [{ message: { tool_calls: [{ function: { name: 'answer', arguments: '{"say":"Food has ₹840 left.\n\nIt \\"lasts\\".",\n"show":["c1"]}' } }] } }] }) });
  const response = await ask(live.app, { ...question, steps: [step] });
  assert.deepEqual(await response.json(), { answer: { say: 'Food has ₹840 left.\n\nIt "lasts".', show: ['c1'] } });
  assert.equal(live.sent.length, 1);
});

test('one charge covers a repair, with the exact problem sent as a tool result', async () => {
  const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_URL: 'http://localhost:8792', SARVAM_AGENT_MODEL: 'sarvam-105b-conversations' });
  const sent: { model: string; messages: { tool_calls: { id: string }[]; role: string; tool_call_id: string; content: string }[] }[] = [];
  const provider = new LiveProvider(new Sarvam('', { base: settings.sarvamUrl, fetch: async (_, init) => {
    sent.push(JSON.parse(String(init?.body)));
    return sent.length === 1 ? choose(['look', { ...look, period: 'month' }]) : choose(['look', look]);
  } }), undefined, settings.agentModel);
  const charges: number[] = [];
  const app = makeApp({ settings, provider, charge: n => !!charges.push(n) });
  assert.deepEqual(await (await ask(app, question)).json(), { calls: [call] });
  assert.deepEqual(charges, [1]);
  assert.equal(sent.length, 2);
  assert.equal(sent[0].model, 'sarvam-105b-conversations');
  const [bad, problem] = sent[1].messages.slice(-2);
  assert.equal(bad.tool_calls[0].id, problem.tool_call_id);
  assert.equal(problem.role, 'tool');
  assert.match(problem.content, /look\.period.*this_month/);
});

test('drop bad calls after one retry, and cap a batch at four', async () => {
  const bad: [string, object] = ['web', { query: 'unsafe@query' }];
  const mixed = liveApp({ [chat]: [choose(['look', look], bad), choose(bad)] });
  assert.deepEqual(await (await ask(mixed.app, question)).json(), { calls: [call] });
  assert.doesNotMatch(JSON.stringify(await mixed.sent[1].json()), /unsafe@query/);
  const batch = liveApp({ [chat]: choose(['look', look], ['status', { of: 'left' }], ['status', { of: 'goal' }], ['status', { of: 'bills' }], ['status', { of: 'saved' }]) });
  assert.deepEqual((await (await ask(batch.app, question)).json()).calls.map((c: { id: string }) => c.id), ['c1', 'c2', 'c3', 'c4']);
  for (const [data, choice] of [
    [{ ...question, last: true }, choose(['look', look])],
    [question, choose(['web', { query: 'unsafe@query' }])],
  ] as const) {
    const live = liveApp({ [chat]: choice });
    assert.equal((await ask(live.app, data)).status, 502);
    assert.equal(live.sent.length, 2);
  }
});

test('an unsupported SIP rate or invalid sum reference must be corrected before the phone sees it', async () => {
  const sip = { what: 'sip', amount: 5000, months: 24, rate: 8, title: 'Projected value', unit: 'rupees' };
  const follow = { say: 'Which rate would you like to try?', show: [] };
  for (const args of [sip, { what: 'sum', sum: '{c8}/4', title: 'Each', unit: 'rupees' }]) {
    const live = liveApp({ [chat]: [choose(['work_out', args]), choose(['answer', follow])] });
    const response = await ask(live.app, { ...question, heard: '₹5000 per month SIP for 24 months?' });
    assert.deepEqual(await response.json(), { answer: follow });
    assert.equal(live.sent.length, 2);
  }
  const live = liveApp({ [chat]: choose(['work_out', sip]) });
  const response = await ask(live.app, { ...question, heard: '₹5000 per month SIP for 24 months at 8%?' });
  assert.deepEqual(await response.json(), { calls: [{ id: 'c1', name: 'work_out', args: sip }] });
});

test('a retry cannot duplicate an accepted action and malformed arguments are never replayed as broken JSON', async () => {
  const action = { what: 'plan', amount: 200, item: 'dinner' };
  const live = liveApp({ [chat]: [
    reply({ choices: [{ message: { tool_calls: [
      { function: { name: 'do', arguments: JSON.stringify(action) } }, { function: { name: 'look', arguments: '{bad' } },
    ] } }] }),
    choose(['do', action], ['look', look]),
  ] });
  const res = await ask(live.app, { ...question, heard: 'Plan ₹200 for dinner and show my food spending.' });
  assert.deepEqual(await res.json(), { calls: [{ id: 'c1', name: 'do', args: action }, { ...call, id: 'c2' }] });
  const retry = await live.sent[1].json();
  assert.equal(retry.messages.at(-2).tool_calls[0].function.arguments, '{}');
});

test('an answer that runs on is repaired once, and a picture that isn’t there or a suggestion too many is only dropped', async () => {
  const long = { say: 'word '.repeat(140), show: ['c1'] };
  const short = { say: 'The bank has ₹9,000.', show: ['c1'] };
  const bank = { calls: [{ id: 'c1', name: 'status', args: { of: 'bank' } }], results: [{ id: 'c1', text: '₹9,000 in the bank now.' }] };
  const data = { ...question, heard: 'Bank balance?', steps: [bank], last: true };
  const live = liveApp({ [chat]: [choose(['answer', long]), choose(['answer', short])] });
  assert.deepEqual(await (await ask(live.app, data)).json(), { answer: short });
  assert.equal(live.sent.length, 2);
  assert.deepEqual((await live.sent[1].json()).tool_choice, { type: 'function', function: { name: 'answer' } });
  const loose = liveApp({ [chat]: choose(['answer', { ...short, show: ['c1', 'c9'], next: ['a', 'b', 'c', 'd'], told: [] }]) });
  assert.deepEqual(await (await ask(loose.app, data)).json(), { answer: { ...short, next: ['a', 'b', 'c'] } });
  assert.equal(loose.sent.length, 1);
});

test('an answer that hangs is asked for once more, and a refusal is not', async () => {
  let asked = 0;
  assert.equal(await sooner(() => (++asked === 1 ? new Promise<string>(() => {}) : Promise.resolve('second')), 5), 'second');
  assert.equal(asked, 2);
  asked = 0;
  await assert.rejects(sooner(() => { asked++; return Promise.reject(new Error('no')); }, 5), /no/);
  await new Promise((done) => setTimeout(done, 15));
  assert.equal(asked, 1);
});
