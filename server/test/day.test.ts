import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createApp } from '../src/app.ts';
import { day, isDay, readDay } from '../src/day.ts';
import { readSettings } from '../src/settings.ts';

const data = {
  lang: 'en-IN', facts: [{ id: 'f1', kind: 'way', line: 'One fewer food order a week. You could keep ₹1,040 a month. 10 in December, ₹2,731.' }], hello: [{ id: 'h1', line: 'You have ₹4,190 left to spend this month.' }],
  asks: [{ id: 'q1', line: 'Where could I save the most?' }], banners: [[{ id: 'b1_1', line: '₹1,831 went to Swiggy this month' }, { id: 'b1_2', line: 'Goa trip needs ₹13,250 more' }]], liked: ['way'],
};
const good = { home: { fact: 'f1', title: 'One fewer food order', note: 'You could keep ₹1,040 a month.' }, tell: false, hello: { fact: 'h1', line: 'You have ₹4,190 left to spend this month.' }, asks: ['q1'], banners: ['b1_2'] };

test('a day is finished sentences under short marks, and nothing that says who somebody is', () => {
  assert.deepEqual(readDay(data), data);
  const line = (text: string) => ({ ...data, facts: [{ ...data.facts[0], line: text }] });
  for (const bad of [{ ...data, note: 'free text' }, { ...data, lang: 'ta-IN' }, { ...data, facts: [], hello: [] }, { ...data, facts: Array(11).fill(data.facts[0]) }, line('Paid to asha@okbank twice.'), line('Account 123456789012 paid it.'), line('<b>₹40 more</b> on food'),
    { ...data, facts: [{ ...data.facts[0], id: 'month:Fatima' }] }, { ...data, liked: ['Fatima Demowala'] }, { ...data, banners: [[data.banners[0][0]]] }]) assert.throws(() => readDay(bad), { status: 422 });
});

test('one strict 105B call without reasoning that can only choose what was offered, and nothing when it breaks', async () => {
  let calls = 0;
  const ask = (content: string) => day({ async chat(body, _, options) {
    calls++;
    assert.deepEqual([body.model, body.reasoning_effort, options?.retry], ['sarvam-105b', null, false]);
    const { json_schema: { strict, schema } } = body.response_format as { json_schema: { strict: boolean; schema: { properties: { home: { properties: { fact: { enum: string[] } } } } } } };
    assert.deepEqual([strict, schema.properties.home.properties.fact.enum], [true, ['', 'f1']]);
    return { content };
  } }, readDay(data));
  assert.deepEqual(await ask(JSON.stringify(good)), good);
  for (const broken of ['bad', JSON.stringify({ ...good, home: { ...good.home, fact: 'f7' } }), JSON.stringify({ ...good, total: 42 })]) assert.deepEqual(await ask(broken), {});
  assert.equal(calls, 4);
});

test('the same address answers the day and an older version of the app', async () => {
  const seen: string[] = [];
  const app = createApp({
    settings: readSettings({ SARVAM_MODE: 'mock' }), allow: () => true, clientIp: () => 'x',
    provider: { day: async () => { seen.push('day'); return good; }, notice: async () => { seen.push('notice'); return []; } } as never,
  });
  const post = async (body: object) => (await app.request('/v1/notice', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).json();
  assert.deepEqual(await post(data), good);
  assert.deepEqual(await post({ through: 20, tables: [['Uber', 'cab', 'all', [5, 2000, 400], [5, 1000, 200], [4, 800, 200]]], said: [], useful: [], ignored: [], resting: [] }), { claims: [] });
  assert.deepEqual(seen, ['day', 'notice']);
  assert.ok(isDay(data) && !isDay({ tables: [] }) && !isDay(undefined));
});
