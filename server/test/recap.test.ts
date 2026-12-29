import assert from 'node:assert/strict';
import { test } from 'node:test';
import { liveApp, reply } from './helpers.ts';

const facts = ['clock', 'orders', 'repeat', 'busy', 'three', 'baskets'].map(id => ({ id, title: 'Payment times', focus: '₹432', weight: 42, line: 'The total came to ₹432.' }));
const body = { lang: 'mr-IN', look: 'story', facts };
const request = (app: ReturnType<typeof liveApp>['app'], data: unknown = body) => app.request('/v1/recap', { method: 'POST', body: JSON.stringify(data) });
const path = '/v2/chat/completions';

test('the editor makes one budgeted 105B call, with strict ids and no retries', async () => {
  const pages = facts.slice(0, 5).reverse().map(({ id, title, line }) => ({ id, title, line }));
  const costs: number[] = [];
  const { app, sent } = liveApp({ [path]: reply({ choices: [{ message: { content: JSON.stringify({ pages }) } }] }) }, cost => { costs.push(cost); return true; });
  const response = await request(app);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { pages });
  assert.ok(costs.length === 1 && costs[0] > 0);
  assert.equal(sent.length, 1);
  const model = await sent[0].json();
  assert.equal(model.model, 'sarvam-105b');
  assert.equal(model.response_format.json_schema.strict, true);
  assert.deepEqual(model.response_format.json_schema.schema.properties.pages.items.properties.id.enum, facts.map(f => f.id));
  assert.match(model.messages[0].content, /Marathi/);
  const denied = liveApp({}, () => false);
  assert.equal((await request(denied.app)).status, 429);
  assert.equal(denied.sent.length, 0);
  const broken = liveApp({ [path]: reply({}, 500) });
  await request(broken.app);
  assert.equal(broken.sent.length, 1);
});

test('bad facts never reach a model and bad replies give no selection', async () => {
  const { app, sent } = liveApp({ [path]: reply({ choices: [{ message: { content: 'invalid' } }] }) });
  for (const bad of [{ ...body, extra: 'x' }, { ...body, facts: facts.slice(0, 4) }, ...['@', '०१२३४५', '123456'].map(line => ({ ...body, facts: [{ ...facts[0], line }, ...facts.slice(1)] }))]) {
    assert.equal((await request(app, bad)).status, 422);
  }
  assert.equal(sent.length, 0);
  assert.deepEqual(await (await request(app)).json(), { pages: [] });
});
