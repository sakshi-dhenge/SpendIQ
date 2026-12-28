import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Request as Turn } from '../../app/src/ai/agent/types.ts';
import { newNames } from '../../app/src/ai/names.ts';
import { briefFor, mask, requestFor } from '../../app/src/ai/outbound.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSpends } from '../../app/src/core/seed.ts';
import { earlierSpends } from '../../app/src/core/seedEarlier.ts';
import { brief } from '../evals/brief.ts';
import { readAgent } from '../src/wire.ts';
import { liveApp, reply } from './helpers.ts';

const chat = '/v2/chat/completions';
const question: Turn = { heard: 'How much on food?', lang: 'en-IN', brief, steps: [] };
const ask = (app: ReturnType<typeof liveApp>['app'], value: unknown) =>
  app.request('/v1/agent', { method: 'POST', body: JSON.stringify(value), headers: { 'content-type': 'application/json' } });
const answered = reply({ choices: [{ message: { tool_calls: [{ function: { name: 'answer', arguments: '{"say":"Here it is.","show":[]}' } }] } }] });

test('unknown fields and private strings at any depth never reach a provider or the log', async (t) => {
  const lines: string[] = [];
  t.mock.method(console, 'warn', (...args: unknown[]) => lines.push(args.join(' ')));
  const live = liveApp({});
  const bad = 'private-123456';
  const [place] = brief.places;
  const values = [
    { ...question, heard: 'private@bank' }, { ...question, heard: '१२३४५६' }, { ...question, [bad]: true },
    { ...question, brief: { ...brief, knows: [bad] } }, { ...question, brief: { ...brief, [bad]: 1 } },
    { ...question, brief: { ...brief, goal: { ...brief.goal, name: bad } } }, { ...question, brief: { ...brief, goal: { ...brief.goal, [bad]: true } } },
    { ...question, brief: { ...brief, places: [{ ...place, who: bad }] } }, { ...question, brief: { ...brief, places: [{ ...place, budget: 'private@bank' }] } },
    { ...question, brief: { ...brief, places: [place, place] } },
    { ...question, before: [{ heard: bad, say: '' }] }, { ...question, before: [{ heard: 'ok', say: 'private@bank' }] },
    { ...question, before: [{ heard: 'ok', say: 'ok', [bad]: 'ok' }] }, { ...question, before: Array(5).fill({ heard: 'ok', say: 'ok' }) },
  ];
  for (const value of values) assert.equal((await ask(live.app, value)).status, 422);
  assert.equal(live.sent.length, 0);
  assert.equal(lines.length, values.length);
  assert.ok(lines.every((s) => /^[a-zA-Z]+$/.test(s)));
});

test('what the phone makes of a real month passes, with a person as a tag', () => {
  const spends = [...earlierSpends, ...seedSpends, { id: 'x', at: '2026-12-20T20:00:00', merchant: 'Fatima Demowala', amount: 9000, categoryId: 'other', source: 'sms' as const, place: { name: 'Fatima Demowala', kind: 'person' as const, by: 'you' as const } }];
  const names = newNames();
  const heard = mask('Fatima ko kitna diya?', spends, names);
  const request = requestFor({ heard, lang: 'hi-IN', brief: briefFor({ categories: seedCategories, goal: seedGoal, spends, skips: [] }, [], new Date(DEMO_NOW), names), steps: [] });
  assert.deepEqual(readAgent(request), request);
  assert.equal(request.heard, 'person_1 ko kitna diya?');
  assert.ok(request.brief.places.some((p) => p.who === 'person_1' && p.now === 9000));
  assert.doesNotMatch(JSON.stringify(request), /fatima|demowala/i);
});

test('the month comes in one order, with a dash for a month nobody saw and a zero for one with nothing in it', async () => {
  const live = liveApp({ [chat]: answered });
  const lines = async (fields: object) => {
    assert.equal((await ask(live.app, { ...question, ...fields })).status, 200);
    return (await live.sent.at(-1)!.json()).messages[1].content.split('\n') as string[];
  };
  const before = [{ heard: 'What changed?', say: 'Uber rose.' }];
  const whole = await lines({ before, brief: { ...brief, goal: { ...brief.goal!, name: 'Goa' } } });
  assert.deepEqual(whole.map((x) => x.split(' ')[0]), ['today', 'knows', 'knows', 'goal', 'month', 'month', 'month', 'b1', 'b2', 'b3', 'b4',
    'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'before', 'now', 'Answer']);
  for (const line of ['goal Goa 22000 14000 2027-02-28', 'b1 food Food 6000 5160 840 4330', 'p4 Cafe eating_out food 1700 8 0 0']) assert.ok(whole.includes(line), line);
  const unseen = await lines({ brief: { ...brief, months: brief.months.slice(1) } });
  for (const line of ['b1 food Food 6000 5160 840 -', 'p4 Cafe eating_out food 1700 8 - -']) assert.ok(unseen.includes(line), line);
});

test('a model that fails or stalls for sixteen seconds is not called again, so the phone can answer', async (t) => {
  const broken = liveApp({ [chat]: reply({}, 503) });
  assert.equal((await ask(broken.app, question)).status, 502);
  assert.equal(broken.sent.length, 1);

  t.mock.timers.enable({ apis: ['Date', 'setTimeout'] });
  let started!: () => void;
  const pending = new Promise<void>((resolve) => { started = resolve; });
  const live = liveApp({ [chat]: (request) => new Promise<Response>((_, reject) => {
    started();
    request.signal.addEventListener('abort', () => reject(request.signal.reason));
  }) });
  const response = ask(live.app, question);
  await pending;
  t.mock.timers.tick(16_000);
  assert.equal((await response).status, 504);
  assert.equal(live.sent.length, 1);
});
