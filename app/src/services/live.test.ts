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
