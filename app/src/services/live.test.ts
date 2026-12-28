import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const calls: { url: string; body: unknown }[] = [];
let failNext = false;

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
    if (url.endsWith('/v1/ask')) {
      return new Response(JSON.stringify({ heard: 'How much left?', route: { kind: 'left' } }), { status: 200 });
    }
    if (url.endsWith('/v1/purchase')) {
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

test('liveCoach reuses recent text route, understand, shop and speak replies and never caches failures', async () => {
  const c = liveCoach('https://example.test');
  calls.length = 0;

  // Failed request is never cached; retry succeeds and is then reused.
  failNext = true;
  await assert.rejects(() => c.route({ kind: 'text', text: 'How much left?' }, 'en-IN', cats));
  const r1 = await c.route({ kind: 'text', text: 'How much left?' }, 'en-IN', cats);
  const r2 = await c.route({ kind: 'text', text: '  How much left?  ' }, 'en-IN', cats);
  assert.deepEqual(r1, r2);
  assert.equal(calls.filter((x) => x.url.endsWith('/v1/ask')).length, 2, 'one failed + one succeeded, third hit cache');

  // Same for understand
  await c.understand({ kind: 'text', text: 'Biryani 500' }, 'en-IN', cats);
  await c.understand({ kind: 'text', text: 'Biryani 500' }, 'en-IN', cats);
  assert.equal(calls.filter((x) => x.url.endsWith('/v1/purchase')).length, 1);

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

test('a follow-up sends just the previous screen and budget hints, and caches by context', async () => {
  const c = liveCoach('https://example.test');
  calls.length = 0;
  const said = { kind: 'text' as const, text: 'And yesterday?' };
  const budgets = [{ ...cats[0], limit: 5000 }];
  const last = { looks: [{ as: 'total' as const, of: { period: 'this_week' as const, budget: 'food' } }] };
  await c.route(said, 'en-IN', budgets, last);
  await c.route(said, 'en-IN', budgets, last);
  await c.route(said, 'en-IN', budgets, { looks: [{ as: 'total', of: { period: 'this_month' } }] });
  await c.route(said, 'en-IN', budgets);
  assert.equal(calls.length, 3);
  const form = calls[0].body as FormData;
  assert.equal(form.get('last'), JSON.stringify(last));
  assert.equal(form.get('categories'), JSON.stringify(cats));
  assert.equal((calls[2].body as FormData).has('last'), false);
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
  const stream = liveCoach('https://example.test', 'demo').listen!('hi-IN', {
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
