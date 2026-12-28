import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test, type TestContext } from 'node:test';
import { serve } from '@hono/node-server';
import { WebSocket, WebSocketServer } from 'ws';
import { listen, sockets } from '../src/listen.ts';
import { readSettings } from '../src/settings.ts';
import { KEY, makeApp } from './helpers.ts';

const headers = { Authorization: 'Bearer demo' };

async function relay(t: TestContext) {
  const fake = new WebSocketServer({ host: '127.0.0.1', port: 0 });
  await once(fake, 'listening');
  const remote = fake.address();
  assert.ok(remote && typeof remote !== 'string');
  const app = makeApp({
    settings: readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: KEY, APP_TOKEN: 'demo', DAILY_LIMIT: '1' }),
    listen: listen(KEY, `ws://127.0.0.1:${remote.port}/speech-to-text-realtime/ws`),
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
    assert.deepEqual(Object.fromEntries(query), { model: 'saaras:v4', language_code: 'mr-IN', sample_rate: '16000',
      encoding: 'linear16', mode: 'transcribe', stream_type: 'fast' });
    ws.send(JSON.stringify({ event: 'session.begin' }));
    ws.on('message', (data, binary) => {
      frames.push(binary ? Buffer.from(data as Buffer) : data.toString());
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
  assert.deepEqual(frames, [audio, '{"event":"end"}']);
  assert.deepEqual(messages, [{ event: 'transcript.partial', text: 'किती' }, { event: 'transcript.final', text: 'किती खर्च झाला?' }]);
  await assert.rejects(once(new WebSocket(url, { headers }), 'open'), /429/);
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
