import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const calls: { url: string; body: unknown }[] = [];
let failNext = false;
let reply: unknown;

const streamBody = (lines: string[]) => new ReadableStream({
  start(controller) {
    controller.enqueue(new TextEncoder().encode(lines.join('\n') + '\n'));
    controller.close();
  },
});

const STUBS: Record<string, string> = {
  'expo/fetch': `export const fetch = (url, init) => globalThis.__liveFetch(url, init);`,
  '../voice/audio': `export const playMp3 = async (bytes) => { globalThis.__played.push(bytes.length); return { stop() {}, done: Promise.resolve() }; }; export const uploadPart = async (f) => f;`,
  './phoneVoice.ts': `export const phoneVoice = { speak: async () => {}, hush: () => {} };`,
};

Object.assign(globalThis, {
  __played: [] as number[],
  __liveFetch: async (url: string, init: { body?: unknown }) => {
    calls.push({ url, body: init.body });
    if (failNext) {
      failNext = false;
      return new Response(JSON.stringify({ error: 'boom' }), { status: 500 });
    }
    if (url.endsWith('/v1/purchase')) {
      if (reply) return new Response(JSON.stringify(reply), { status: 200 });
      return new Response(JSON.stringify({ item: 'Biryani', amount: 500, categoryId: 'food', heard: 'Biryani 500' }), { status: 200 });
    }
    if (url.endsWith('/v1/shop')) {
      const result = { origin: 'live', job: { kind: 'find_product', items: [{ query: 'milk' }] }, recommendation: null, others: [], reason: { comparableShops: 0, feesCouldChangeWinner: false } };
      return new Response(streamBody([
        JSON.stringify({ type: 'job', job: result.job, shops: ['Blinkit'] }),
        JSON.stringify({ type: 'result', result }),
      ]), { status: 200 });
    }
    if (url.endsWith('/v1/speak')) {
      return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  },
});

globalThis.fetch = (globalThis as unknown as { __liveFetch: typeof fetch }).__liveFetch;

registerHooks({
  resolve(specifier, context, next) {
    if (STUBS[specifier]) return { url: `data:text/javascript,${encodeURIComponent(STUBS[specifier])}`, shortCircuit: true };
    return next(specifier, context);
  },
});

const { liveCoach } = await import('./live.ts');
const cats = [{ id: 'food', name: 'Food' }];

test('liveCoach reuses recent understand, shop and speak replies and never caches failures', async () => {
  const c = liveCoach('https://example.test');
  calls.length = 0;

  // A failed request is never cached. The next one succeeds and is then used again.
  failNext = true;
  await assert.rejects(() => c.understand('Biryani 500', 'en-IN', cats));
  const r1 = await c.understand('Biryani 500', 'en-IN', cats);
  const r2 = await c.understand('  Biryani 500  ', 'en-IN', cats);
  assert.deepEqual({ ...r1, heard: '' }, { ...r2, heard: '' });
  assert.equal(calls.filter((x) => x.url.endsWith('/v1/purchase')).length, 2, 'one failed, one succeeded, and the third came from the cache');

  // Shop replays streamed events from cache without hitting the server again
  const seen1: string[] = [];
  const seen2: string[] = [];
  await c.shop({ kind: 'text', text: 'milk' }, 'en-IN', {}, (e) => seen1.push(e.type));
  await c.shop({ kind: 'text', text: 'milk' }, 'en-IN', {}, (e) => seen2.push(e.type));
  assert.deepEqual(seen1, ['job', 'result']);
  assert.deepEqual(seen2, ['job', 'result']);
  assert.equal(calls.filter((x) => x.url.endsWith('/v1/shop')).length, 1);

  // Speak reuses cached MP3 bytes for identical sentence
  await c.speak('Hello there.', 'en-IN');
  await c.speak('Hello there.', 'en-IN');
  assert.equal(calls.filter((x) => x.url.endsWith('/v1/speak')).length, 1);
  assert.deepEqual((globalThis as unknown as { __played: number[] }).__played, [4, 4]);
});

test('one reply serves two people behind the same tag, each with their own name', async () => {
  const c = liveCoach('https://example.test');
  calls.length = 0;
  reply = { item: 'person_1', amount: 500, categoryId: 'food', heard: 'person_1 ko 500 diye' };
  const [a, b] = [await c.understand('Fatima ko 500 diye', 'en-IN', cats), await c.understand('Chintu ko 500 diye', 'en-IN', cats)];
  reply = undefined;
  assert.deepEqual([a.item, a.heard, b.item, b.heard], ['Fatima', 'Fatima ko 500 diye', 'Chintu', 'Chintu ko 500 diye']);
  assert.equal(calls.length, 1);
  assert.equal((calls[0].body as FormData).get('text'), 'person_1 ko 500 diye');
});

test('the voice gets words and no digits, and a line it can’t say stays on the phone', async () => {
  const c = liveCoach('https://example.test');
  calls.length = 0;
  await c.speak('That leaves ₹840 for food.', 'en-IN');
  await c.speak('Paid at 9:30 pm.', 'en-IN');
  await c.speak('₹200 in the bank.', 'en-IN', true);
  assert.deepEqual(calls.map((x) => x.body), [JSON.stringify({ text: 'That leaves about eight hundred rupees for food.', lang: 'en-IN' })]);
});

test('live listening forwards PCM, drains the final words and keeps authorization out of the URL', t => {
  const sent: unknown[] = [];
  let socket!: Fake;
  class Fake {
    onopen!: () => void;
    onclose!: (e: { code: number }) => void;
    onmessage!: (e: { data: string }) => void;
    constructor(url: string, _: unknown, options: unknown) {
      assert.equal(url, 'wss://example.test/v1/listen?lang=hi-IN');
      assert.deepEqual(options, { headers: { Authorization: 'Bearer demo' } });
      socket = this;
    }
    send(data: unknown) { sent.push(data); }
    close() {}
  }
  const original = globalThis.WebSocket;
  t.after(() => { globalThis.WebSocket = original; });
  Object.assign(globalThis, { WebSocket: Fake });
  const stream = liveCoach('https://example.test', 'demo', () => ({ spends: [], categories: [{ id: 'food', name: 'Food', icon: 'food', limit: 1, goal: { kind: 'limit' } }] })).listen!('hi-IN', {
    ready: () => sent.push('ready'), words: (text, final) => sent.push([text, final]), closed: ok => sent.push(ok),
  });
  socket.onopen();
  const frame = new ArrayBuffer(3200);
  stream.send(frame);
  socket.onmessage({ data: JSON.stringify({ event: 'transcript.partial', text: 'कितना' }) });
  stream.end();
  socket.onmessage({ data: JSON.stringify({ event: 'transcript.final', text: 'कितना खर्च?' }) });
  socket.onclose({ code: 1000 });
  assert.deepEqual(sent, ['ready', frame, ['कितना', false], '{"event":"end"}', ['कितना खर्च?', true], true]);
});
