import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mergeSpends } from '../../app/src/core/money.ts';
import { seedSpends } from '../../app/src/core/seed.ts';
import { forwardedIp, memoryLimit } from '../src/limit.ts';
import { readSettings } from '../src/settings.ts';
import { clip, liveApp, makeApp, pdf, PNG, post, reply, speak } from './helpers.ts';

const app = makeApp();

test('health says which mode is running', async () => {
  assert.deepEqual(await (await app.request('/health')).json(), { ok: true, mode: 'mock' });
});

test('mock purchase reads typed text with the app’s own parser', async () => {
  assert.deepEqual(await (await post(app, '/v1/purchase', { text: 'birthday gifts paanch sau', lang: 'hi-IN' })).json(), {
    heard: 'birthday gifts paanch sau', item: 'Birthday gifts', amount: 500, categoryId: 'cat-7f3a', confident: true,
  });
  const unclear = await (await post(app, '/v1/purchase', { text: 'gym membership' })).json();
  assert.deepEqual([unclear.amount, unclear.categoryId, unclear.confident], [0, 'food', false]);
});

test('only hear accepts a recording', async () => {
  assert.deepEqual(await (await post(app, '/v1/hear', { audio: clip('audio/x-m4a') })).json(), { heard: 'What is left for food?' });
  for (const path of ['/v1/purchase', '/v1/answer', '/v1/shop']) {
    assert.equal((await post(app, path, { asked: 'goal', audio: clip() })).status, 422);
  }
  for (const field of ['text', 'categories']) {
    assert.equal((await post(app, '/v1/hear', { audio: clip(), [field]: 'extra' })).status, 422);
  }
});

test('mock speech tells the app to use the phone’s voice', async () => {
  const res = await speak(app, { text: 'About five hundred left', lang: 'mr-IN' });
  assert.equal(res.status, 204);
});

test('mock documents give spends the app can import, counting a known payment once', async () => {
  for (const [kind, file] of [['statement', await pdf(2)], ['upi_lite', PNG], ['receipt', PNG]] as const) {
    const res = await post(app, '/v1/documents', { kind, file });
    const { spends } = await res.json();
    assert.ok(spends.length > 0);
    for (const s of spends) assert.ok(s.source === kind && Number.isInteger(s.amount) && s.amount > 0 && !('hint' in s) && !('id' in s));
  }
  const { spends } = await (await post(app, '/v1/documents', { kind: 'statement', file: await pdf(1) })).json();
  const merged = mergeSpends(seedSpends, spends.map((s: object, i: number) => ({ ...s, id: `new-${i}` })));
  assert.deepEqual(merged.duplicates.map((s) => s.merchant), ['Uber']);
});

test('bad input gets a clear error that never repeats what was sent', async () => {
  const secret = 'PRIVATE-WORDS';
  const cases: [string, Record<string, string | File>, number][] = [
    ['/v1/purchase', {}, 422],
    ['/v1/purchase', { text: 'tea', audio: clip() }, 422],
    ['/v1/purchase', { text: secret.repeat(50) }, 422],
    ['/v1/purchase', { text: 'tea', lang: secret }, 422],
    ['/v1/purchase', { text: 'tea', categories: `[${secret}` }, 422],
    ['/v1/purchase', { text: 'tea', categories: '[]' }, 422],
    ['/v1/hear', { audio: new File([secret], 'a.txt', { type: 'text/plain' }) }, 415],
    ['/v1/hear', { audio: new File([], 'a.m4a', { type: 'audio/mp4' }) }, 422],
    ['/v1/answer', { text: 'tea' }, 422],
    ['/v1/answer', { text: 'tea', asked: secret }, 422],
    ['/v1/answer', { asked: 'goal' }, 422],
    ['/v1/documents', { kind: secret, file: PNG }, 422],
    ['/v1/documents', { kind: 'receipt', file: new File([secret], 'r.pdf', { type: 'application/pdf' }) }, 415],
  ];
  for (const [path, fields, status] of cases) {
    const res = await post(app, path, fields);
    const body = await res.text();
    assert.equal(res.status, status, body);
    assert.equal(JSON.parse(body).retryable, false);
    assert.ok(!body.includes(secret), body);
  }
  assert.equal((await app.request('/v1/purchase', { method: 'POST', body: secret })).status, 400);
  assert.equal((await speak(app, { text: '', lang: 'en-IN' })).status, 422);
  assert.equal((await app.request('/nope')).status, 404);
});

test('PDFs that are locked, too long or too large are refused before they cost anything', async () => {
  const send = async (file: File) => (await post(app, '/v1/documents', { kind: 'statement', file })).status;
  assert.equal(await send(await pdf(15, { packed: true })), 200);
  assert.equal(await send(await pdf(16)), 413);
  assert.equal(await send(await pdf(16, { packed: true })), 413);
  assert.equal(await send(await pdf(1, { extra: '/Encrypt 5 0 R' })), 422);
  assert.equal(await send(new File([new Uint8Array(10_200_000)], 'big.pdf')), 413);
});

test('uploads without a Content-Length are still limited', async () => {
  let left = 30;
  const body = new ReadableStream({ pull: (c) => (left-- > 0 ? c.enqueue(new Uint8Array(1_000_000)) : c.close()) });
  const res = await app.request('/v1/documents', {
    method: 'POST', body, headers: { 'content-type': 'multipart/form-data; boundary=x' }, duplex: 'half',
  } as RequestInit);
  assert.equal(res.status, 413);
});

test('each address has its own limit, and documents use more of it', async () => {
  let time = 0;
  let ip = 'a';
  const limited = makeApp({ allow: memoryLimit(6, () => time), clientIp: () => ip });
  const ask = async () => (await post(limited, '/v1/purchase', { text: 'goal' })).status;
  assert.equal((await post(limited, '/v1/documents', { kind: 'receipt', file: PNG })).status, 200);
  assert.equal(await ask(), 200);
  const refused = await post(limited, '/v1/purchase', { text: 'goal' });
  assert.deepEqual([refused.status, refused.headers.get('retry-after'), (await refused.json()).retryable], [429, '60', true]);
  ip = 'b';
  assert.equal(await ask(), 200);
  ip = 'a';
  time = 60_001;
  assert.equal(await ask(), 200);
  assert.equal((await limited.request('/health')).status, 200);
});

test('a caller can’t dodge the limit by inventing X-Forwarded-For entries', () => {
  assert.equal(forwardedIp('1.1.1.1, 198.51.100.7', 1), '198.51.100.7');
  assert.equal(forwardedIp('1.1.1.1', 0), undefined);
});

test('only listed origins may call from a browser, including when a call fails', async () => {
  const from = (origin: string) => app.request('/v1/purchase', { method: 'POST', headers: { origin } });
  assert.equal((await from('http://localhost:8081')).headers.get('access-control-allow-origin'), 'http://localhost:8081');
  assert.equal((await from('https://evil.example')).headers.get('access-control-allow-origin'), null);
  // The web app under the server's own address needs no listing.
  assert.deepEqual([(await from('http://localhost')).status, (await from('https://evil.example')).status], [400, 403]);
});

test('another website can’t spend the money with a form, and a phone, which sends no Origin, still can', async () => {
  const { app: server, sent } = liveApp({ '/speech-to-text': reply({ transcript: 'tea' }) });
  const send = (headers: Record<string, string>) => {
    const body = new FormData();
    body.set('lang', 'en-IN');
    body.set('audio', clip());
    return server.request('/v1/hear', { method: 'POST', headers, body });
  };
  for (const origin of ['https://evil.example', 'null', 'http://localhost:8081.evil.example', '']) assert.equal((await send({ origin })).status, 403, origin);
  assert.equal(sent.length, 0);
  assert.equal((await send({})).status, 200);
  assert.equal((await send({ origin: 'http://localhost:8081' })).status, 200);
});

test('live mode refuses to start without a key', () => {
  assert.throws(() => readSettings({ SARVAM_MODE: 'live' }), /SARVAM_API_KEY/);
});

test('live authorization precedes charging, and all clients share the daily ceiling', async (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-26T23:59:59Z') });
  // "hello" is five characters, which is exactly one paisa.
  const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', APP_TOKEN: 'demo', DAILY_RUPEES: '0.01' });
  t.mock.method(globalThis, 'fetch', async () => new Response('mp3'));
  const server = makeApp({ settings, clientIp: (c) => c.req.header('ip')! });
  const send = (ip: string, authorization = 'Bearer demo') => server.request('/v1/speak', {
    method: 'POST', headers: { ip, authorization }, body: JSON.stringify({ text: 'hello', lang: 'en-IN' }),
  });
  assert.equal((await server.request('/health')).status, 200);
  assert.equal((await send('a', '')).status, 401);
  assert.equal((await send('a', 'Bearer dem')).status, 401);
  assert.equal((await send('a')).status, 200);
  const blocked = await send('b');
  assert.equal(blocked.status, 429);
  assert.equal((await blocked.json()).retryable, false);
  t.mock.timers.tick(1000);
  assert.equal((await send('b')).status, 200);
});

test('a mock setup answer gives back the words for the app to read', async () => {
  const typed = await (await post(app, '/v1/answer', { asked: 'goal', text: 'a bike by June' })).json();
  assert.deepEqual(typed, { heard: 'a bike by June', answer: null });
});

test('a stand-in stays local and receives no subscription key', async t => {
  for (const value of ['http://example.invalid', 'http://localhost.example.invalid', 'http://127.0.0.2',
    'ws://localhost', 'http://localhost@remote', 'http://localhost/path', 'http://localhost:65536']) {
    assert.throws(() => readSettings({ SARVAM_URL: value, SARVAM_MODE: 'live' }));
  }
  const settings = readSettings({ SARVAM_URL: 'http://localhost:9876/', SARVAM_MODE: 'live' });
  const server = makeApp({ settings });
  assert.deepEqual(await (await server.request('/health')).json(), { ok: true, mode: 'stand-in' });
  const requests: Request[] = [];
  t.mock.method(globalThis, 'fetch', async (input: RequestInfo | URL, init?: RequestInit) => {
    requests.push(new Request(input, init));
    return Response.json({ transcript: 'test' });
  });
  const res = await post(server, '/v1/hear', { audio: clip() });
  assert.deepEqual(await res.json(), { heard: 'test' });
  assert.equal(requests[0].url, 'http://localhost:9876/speech-to-text');
  assert.equal(requests[0].headers.has('api-subscription-key'), false);
});
