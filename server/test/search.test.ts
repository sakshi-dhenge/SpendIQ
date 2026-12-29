import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searcher } from '../src/search.ts';
import { readSettings } from '../src/settings.ts';
import { makeApp, reply } from './helpers.ts';

const question = { query: 'India money rules', lang: 'en-IN' } as const;
const result = (site: string) => ({ url: 'https://' + site + '/rates', title: '<b>Rates</b>', highlights: ['<p>India &amp; rates</p> ', 'a'.repeat(1200)], published_date: '2026-12-04T00:00:00.000Z' });
const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fixture', SARVAM_SEARCH_AGENT: 'agent', SEARCH_DAILY_LIMIT: '1', FAIR_PRICES: 'off' });

/** Sarvam as it answered on 29 December 2026: a conversation, then events in pieces that end anywhere. */
function sarvam(events: object[], sent: Request[] = []) {
  const text = events.map((e, i) => `id: ${i}\ndata: ${JSON.stringify(e)}\n\n`).join(': ping\n\n');
  return async (input: RequestInfo | URL, init?: RequestInit) => {
    const call = new Request(input, init);
    sent.push(call);
    if (call.method === 'DELETE') return new Response(null, { status: 204 });
    if (call.url.endsWith('/conversations')) return reply({ id: 'talk' }, 201);
    const bytes = new TextEncoder().encode(text);
    return new Response(new ReadableStream({ start(c) { for (let at = 0; at < bytes.length; at += 37) c.enqueue(bytes.slice(at, at + 37)); c.close(); } }));
  };
}

test('search rejects private text and extra fields before charging, and never pretends to find pages', async () => {
  const app = makeApp();
  for (const [body, expected] of [
    [{ ...question, query: 'bank@upi' }, 422], [{ ...question, query: 'id 123456' }, 422],
    [{ ...question, query: 'ask person_1' }, 422], [{ ...question, lang: 'en' }, 422], [{ ...question, balance: 9 }, 422], [question, 200],
  ] as const) {
    const response = await app.request('/v1/search', { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } });
    assert.equal(response.status, expected);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    if (response.ok) assert.deepEqual(await response.json(), { found: [] });
  }
});

test('Sarvam searches with nothing but the words, its pages are ranked and cut, and the conversation is deleted', async () => {
  let paise = 0;
  const sent: Request[] = [];
  const search = searcher(settings, n => !!(paise += n), sarvam([
    { type: 'start' }, { type: 'tool-input-available', toolName: 'web_search', input: { query: question.query } },
    { type: 'tool-output-available', output: { results: [
      result('rbi.org.in.example.com'), result('example.org'), result('example.net'), result('example.com'),
      { ...result('bad.org'), url: 'javascript:alert(1)' }, result('www.rbi.org.in'), result('www.rbi.org.in'),
      { ...result('investor.sebi.gov.in'), published_date: undefined }, result('bank.sbi'),
    ] } },
    { type: 'text-delta', delta: 'Nobody waits for this' },
  ], sent));
  const pages = await search(question);
  assert.deepEqual(pages.map(p => p.site), ['rbi.org.in', 'investor.sebi.gov.in', 'bank.sbi', 'rbi.org.in.example.com']);
  assert.ok(pages.every(p => p.title === 'Rates' && p.text.length === 900 && p.text.startsWith('India & rates')));
  assert.deepEqual(pages.map(p => p.date), ['2026-12-04', undefined, '2026-12-04', '2026-12-04']);
  assert.deepEqual(sent.map(r => r.method + ' ' + new URL(r.url).pathname), ['POST /v1/conversations', 'POST /v1/responses', 'DELETE /v1/conversations/talk']);
  assert.deepEqual(await sent[0].json(), { agentId: 'agent' });
  const { message, ...rest } = await sent[1].json() as { message: { id: string; role: string; parts: unknown[] } };
  assert.deepEqual(rest, { id: 'talk', agentId: 'agent' });
  assert.deepEqual({ ...message, id: '' }, { id: '', role: 'user', parts: [{ type: 'text', text: question.query }] });
  assert.deepEqual(await search(question), []);
  assert.equal(paise, 100);
  assert.equal(sent.length, 3);
});

test('a search that fails finds nothing, and is still deleted', async () => {
  for (const events of [[{ type: 'error', errorText: 'busy' }], [{ type: 'tool-output-error' }], [{ type: 'finish' }], [{ type: 'tool-output-available', output: 'odd' }]]) {
    const sent: Request[] = [];
    assert.deepEqual(await searcher(settings, () => true, sarvam(events, sent))(question), []);
    assert.equal(sent.at(-1)!.method, 'DELETE');
  }
  assert.deepEqual(await searcher(settings, () => true, async () => { throw new Error('Offline'); })(question), []);
});

test('the stand-in comes first, and without an agent, a search left or money nothing is sent', async () => {
  const sent: Request[] = [];
  const fake = async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push(new Request(input, init));
    return reply({ results: [result('npci.org.in')] });
  };
  const local = searcher({ ...settings, sarvamUrl: 'http://127.0.0.1:8792' }, () => true, fake);
  assert.equal((await local(question))[0].site, 'npci.org.in');
  assert.equal(sent[0].url, 'http://127.0.0.1:8792/search');
  assert.deepEqual(await sent[0].json(), question);
  assert.deepEqual(await searcher({ ...settings, searchAgent: '' }, () => true, fake)(question), []);
  assert.deepEqual(await searcher(settings, () => false, fake)(question), []);
  assert.deepEqual(await searcher(settings, () => true, fake, () => false)(question), []);
  assert.equal(sent.length, 1);
});
