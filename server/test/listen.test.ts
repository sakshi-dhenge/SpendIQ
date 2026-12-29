import assert from 'node:assert/strict';
import { once } from 'node:events';
import { NAME } from '../src/prompts.ts';
import { test, type TestContext } from 'node:test';
import { serve } from '@hono/node-server';
import { WebSocket, WebSocketServer } from 'ws';
import { listen, realtime, sockets } from '../src/listen.ts';
import { relay as startRelay } from '../src/listenRelay.ts';
import { readSettings } from '../src/settings.ts';
import { KEY, makeApp } from './helpers.ts';

const headers = { Authorization: 'Bearer demo' };

async function relay(t: TestContext, local = false) {
  const fake = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await once(fake, 'listening');
  const remote = fake.address();
  assert.ok(remote && typeof remote !== 'string');
  const base = `http://127.0.0.1:${remote.port}`;
  const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: KEY, APP_TOKEN: 'demo', DAILY_RUPEES: '0.25', SARVAM_URL: local ? base : undefined });
  const app = makeApp({
    settings,
    listen: listen(settings.apiKey, realtime(settings.sarvamUrl ?? base)),
  });
  const websocket = sockets();
  const server = serve({ fetch: app.fetch, websocket, hostname: '127.0.0.1', port: 0 });
  await once(server, 'listening');
  t.after(async () => {
    const closed = Promise.all([once(fake, 'close'), once(server, 'close'), once(websocket.server, 'close')]);
    for (const ws of [...fake.clients, ...websocket.server.clients]) ws.terminate();
    fake.close();
    server.close();
    await closed;
  });
  const address = server.address();
  assert.ok(address && typeof address !== 'string');
  return { fake, url: `ws://127.0.0.1:${address.port}/v1/listen?lang=mr-IN` };
}

test('binary PCM reaches the authenticated upstream and only partial and final text return', { timeout: 5000 }, async t => {
  const { fake, url } = await relay(t);
  const frames: (string | Buffer)[] = [];
  fake.on('connection', (ws, req) => {
    assert.equal(req.headers['api-subscription-key'], KEY);
    assert.equal(req.headers.authorization, undefined);
    const query = new URL(req.url!, 'http://localhost').searchParams;
    const terms = JSON.parse(query.get('keyterms')!);
    assert.ok(terms.includes(NAME));
    query.delete('keyterms');
    assert.deepEqual(Object.fromEntries(query), { model: 'saaras:v4', language_code: 'mr-IN', sample_rate: '16000',
      encoding: 'linear16', mode: 'codemix', stream_type: 'fast', endpointing: 'manual' });
    ws.send(JSON.stringify({ event: 'session.begin' }));
    ws.on('message', (data, binary) => {
      frames.push(binary ? Buffer.from(data as Buffer) : data.toString());
      if (!binary && !data.toString().includes('"end"')) return;
      ws.send(JSON.stringify({ event: binary ? 'transcript.partial' : 'transcript.final', text: binary ? 'किती' : 'किती खर्च झाला?', extra: 'private' }));
      if (!binary) ws.send(JSON.stringify({ event: 'session.end' }));
    });
  });
  await assert.rejects(once(new WebSocket(url), 'open'), /401/);
  await assert.rejects(once(new WebSocket(url.replace('mr-IN', 'bad'), { headers }), 'open'), /422/);
  const phone = new WebSocket(url, { headers });
  const messages: unknown[] = [];
  phone.on('message', data => messages.push(JSON.parse(data.toString())));
  await once(phone, 'open');
  const audio = Buffer.alloc(3200, 1);
  phone.send(audio);
  phone.send('{"event":"end"}');
  assert.equal((await once(phone, 'close'))[0], 1000);
  assert.deepEqual(frames, ['{"event":"speech_start"}', audio, '{"event":"speech_end"}', '{"event":"end"}']);
  assert.deepEqual(messages, [{ event: 'transcript.partial', text: 'किती' }, { event: 'transcript.final', text: 'किती खर्च झाला?' }]);
  await assert.rejects(once(new WebSocket(url, { headers }), 'open'), /429/);
});

test('a failed upgrade keeps the query and shop names out of the error log', async t => {
  const lines: string[] = [];
  for (const level of ['log', 'warn', 'error', 'info'] as const) {
    t.mock.method(console, level, (...args: unknown[]) => lines.push(args.join(' ')));
  }
  const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: KEY, APP_TOKEN: 'demo' });
  const app = makeApp({ settings, listen: async c => { throw new Error(c.req.url); } });
  const url = '/v1/listen?lang=hi-IN&terms=' + encodeURIComponent('["PrivateShop"]');
  const response = await app.request(url, { headers: { ...headers, Upgrade: 'websocket' } });
  assert.equal(response.status, 500);
  assert.match(lines.join(' '), /unexpected/);
  assert.doesNotMatch(lines.join(' '), /terms=|PrivateShop|lang=hi-IN/);
});

test('one unmatched PCM byte ends both sides', { timeout: 5000 }, async t => {
  const { fake, url } = await relay(t);
  const connected = once(fake, 'connection');
  const phone = new WebSocket(url, { headers });
  await once(phone, 'open');
  const [ws] = await connected;
  const closed = once(ws, 'close');
  phone.send(Buffer.alloc(1));
  assert.equal((await once(phone, 'close'))[0], 1008);
  await closed;
});

test('even a silent connection is cut off at 30 seconds', { timeout: 5000 }, async t => {
  const { fake, url } = await relay(t);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const connected = once(fake, 'connection');
  const phone = new WebSocket(url, { headers });
  await once(phone, 'open');
  const [ws] = await connected;
  const closed = once(ws, 'close');
  t.mock.timers.tick(29_999);
  assert.equal(phone.readyState, WebSocket.OPEN);
  t.mock.timers.tick(1);
  assert.equal((await once(phone, 'close'))[0], 1008);
  await closed;
});

test('plain POST explains the required upgrade, and minute limits apply before opening a socket', async () => {
  assert.equal((await makeApp().request('/v1/listen', { method: 'POST' })).status, 426);
  assert.equal((await makeApp({ allow: () => false }).request('/v1/listen', { headers: { Upgrade: 'websocket' } })).status, 429);
});

test('a stand-in uses the same local origin for realtime speech with no key', { timeout: 5000 }, async t => {
  const { fake, url } = await relay(t, true);
  const connected = once(fake, 'connection');
  const phone = new WebSocket(url, { headers });
  const closed = once(phone, 'close');
  const [ws, request] = await connected;
  assert.equal(request.headers['api-subscription-key'], undefined);
  assert.equal(new URL(request.url, 'http://localhost').pathname, '/speech-to-text-realtime/ws');
  ws.send(JSON.stringify({ event: 'session.end' }));
  await closed;
});

test('the relay queues through end, drains every final and closes once', () => {
  const sent: unknown[] = [], frames: unknown[] = [], codes: number[] = [];
  const session = startRelay({ bufferedAmount: 0, send: s => sent.push(JSON.parse(s)), close: c => codes.push(c) }, () => {});
  const pcm = new ArrayBuffer(3200);
  session.audio(pcm);
  session.audio('{ "event": "end" }');
  session.open(frame => frames.push(frame));
  assert.equal(frames[1], pcm);
  assert.deepEqual([frames[0], ...frames.slice(2)], ['{"event":"speech_start"}', '{"event":"speech_end"}', '{"event":"end"}']);
  const final = { event: 'transcript.final', text: 'test' };
  session.transcript(JSON.stringify({ ...final, private: true }));
  session.transcript(JSON.stringify(final));
  assert.deepEqual(sent, [final, final]);
  assert.deepEqual(codes, []);
  session.transcript('{"event":"session.end"}');
  session.failed();
  assert.deepEqual(codes, [1000]);
});

test('the relay bounds the handshake and total PCM and stops on bad upstream data', () => {
  const codes: number[] = [];
  const start = () => startRelay({ bufferedAmount: 0, send: () => assert.fail(), close: c => codes.push(c) }, () => {});
  const pending = start();
  for (let i = 0; i < 250; i++) pending.audio(new ArrayBuffer(2));
  assert.deepEqual(codes, []);
  pending.audio(new ArrayBuffer(2));
  const active = start();
  active.open(() => {});
  for (let i = 0; i < 60; i++) active.audio(new ArrayBuffer(16_000));
  assert.deepEqual(codes, [1008]);
  active.audio(new ArrayBuffer(2));
  start().transcript('{"event":"error"}');
  start().transcript('{"event":"transcript.final","text":false}');
  assert.deepEqual(codes, [1008, 1008, 1011, 1011]);
});
