import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Failed } from './live.ts';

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

const { liveCoach, wayTo } = await import('./live.ts');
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

/** Puts one server behind the next calls, and says how often it was asked. */
function behind(t: { after(f: () => void): void }, answer: (n: number, init?: RequestInit) => Response | Promise<Response>) {
  const was = globalThis.fetch;
  t.after(() => { globalThis.fetch = was; });
  const asked: string[] = [];
  globalThis.fetch = (async (url: string, init?: RequestInit) => { asked.push(new URL(url).pathname); return answer(asked.length, init); }) as typeof fetch;
  return asked;
}
const says = (status: number, body: unknown) => () => new Response(JSON.stringify(body), { status });
const page = (status: number) => () => new Response('<html>Sign in to continue</html>', { status, headers: { 'content-type': 'text/html' } });
const clip = { uri: 'x', name: 'speech.m4a', mime: 'audio/mp4' };
const never = (_: number, init?: RequestInit) => new Promise<Response>((_go, fail) => init?.signal?.addEventListener('abort', () => fail(new DOMException('Aborted', 'AbortError'))));

test('a failed call says whether the way was lost, our side is busy or today’s limit is used up, and is not sent twice', async (t) => {
  const cases: [() => Response, string | undefined][] = [
    [says(429, { error: 'Today’s limit is used up.', retryable: false }), 'limit'], [says(429, { error: 'Wait a minute.', retryable: true }), 'busy'],
    [says(500, { error: 'Something went wrong.', retryable: true }), 'busy'], [says(503, { error: 'Not available.', retryable: false }), 'busy'], [page(502), 'busy'],
    [page(200), 'lost'], [page(403), 'lost'], [() => { throw new TypeError('Failed to fetch'); }, 'lost'],
    [says(422, { error: 'We didn’t hear anything.', retryable: true }), undefined],
  ];
  for (const [answer, why] of cases) {
    const asked = behind(t, answer);
    const e = await liveCoach('https://example.test').hear(clip, 'en-IN').then(() => assert.fail('It worked'), (x: Failed) => x);
    assert.equal(e.why, why);
    assert.equal(asked.length, 1);
    if (!why) assert.equal(e.code, 422);
  }
});

test('only a call that never left the phone is quietly sent once more', async (t) => {
  const gone = () => { throw new Error('fetch failed: Unable to resolve host "example.test"'); };
  const asked = behind(t, (n) => (n === 1 ? gone() : new Response(JSON.stringify({ heard: 'kitna bacha?' }))));
  assert.equal(await liveCoach('https://example.test').hear(clip, 'en-IN'), 'kitna bacha?');
  assert.equal(asked.length, 2);
  const still = behind(t, gone);
  await assert.rejects(() => liveCoach('https://example.test').hear(clip, 'en-IN'), (e: Failed) => e.why === 'lost');
  assert.equal(still.length, 2);
});

test('nobody waits longer than a call is worth, and a reply that never comes is a lost connection', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  behind(t, never);
  const c = liveCoach('https://example.test');
  for (const [call, ms] of [[() => c.hear(clip, 'en-IN'), 18_000], [() => c.understand('Biryani 500', 'en-IN', cats), 8000]] as const) {
    let why: string | undefined;
    const over = call().catch((e: Failed) => { why = e.why; });
    for (let i = 0; i < 20; i++) await Promise.resolve();
    t.mock.timers.tick(ms - 1);
    for (let i = 0; i < 20; i++) await Promise.resolve();
    assert.equal(why, undefined);
    t.mock.timers.tick(1);
    await over;
    assert.equal(why, 'lost');
  }
});

test('a login page is never played as sound, and after a lost connection the phone speaks at once until something arrives', async (t) => {
  const played = (globalThis as unknown as { __played: number[] }).__played;
  played.length = 0;
  const c = liveCoach('https://example.test');
  const wifi = behind(t, page(200));
  await c.speak('Food is over.', 'en-IN');
  await c.speak('Food is over.', 'en-IN');
  assert.deepEqual([wifi.length, played.length], [1, 0]);
  const back = behind(t, (n) => (n === 1 ? new Response(JSON.stringify({ heard: 'ok' })) : new Response(new Uint8Array([1, 2]))));
  await c.hear(clip, 'en-IN');
  await c.speak('Food is over.', 'en-IN');
  assert.deepEqual([back, played], [['/v1/hear', '/v1/speak'], [2]]);
});

test('the way is opened ahead at most once a minute, asks again after a failure, and only believes our server', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 1_000_000 });
  const settle = async () => { for (let i = 0; i < 30; i++) await Promise.resolve(); };
  const way = wayTo('https://example.test');
  const lost = behind(t, page(200));
  await assert.rejects(way.ask, (e: Failed) => e.why === 'lost');
  way.warm(); way.warm(); await settle();
  assert.equal(lost.length, 2, 'two at once are one');
  const well = behind(t, says(200, { ok: true, mode: 'live' }));
  way.warm(); await settle();
  way.warm(); t.mock.timers.tick(59_000); way.warm(); await settle();
  assert.equal(well.length, 1);
  t.mock.timers.tick(2000); way.warm(); await settle();
  assert.equal(well.length, 2);
  assert.deepEqual(await way.ask(), { mode: 'live' });
});

test('streaming agent lead prefetches sentence 1 speech once and speak reuses it', async (t) => {
  const seen: string[] = [];
  const was = globalThis.fetch;
  const wasLive = (globalThis as unknown as { __liveFetch: typeof fetch }).__liveFetch;
  const handler = async (url: string, init?: RequestInit) => {
    seen.push(new URL(url).pathname);
    if (url.endsWith('/v1/agent')) {
      return new Response(streamBody([
        JSON.stringify({ event: 'lead', text: 'Food has ₹840 left.' }),
        JSON.stringify({ event: 'reply', reply: { answer: { say: 'Food has ₹840 left.\n\nMost went to Swiggy.', show: [] } } }),
      ]), { status: 200, headers: { 'content-type': 'application/x-ndjson' } });
    }
    if (url.endsWith('/v1/speak')) return new Response(new Uint8Array([9, 8, 7]), { status: 200 });
    return new Response('{}', { status: 200 });
  };
  globalThis.fetch = handler as typeof fetch;
  (globalThis as unknown as { __liveFetch: typeof fetch }).__liveFetch = handler as typeof fetch;
  t.after(() => {
    globalThis.fetch = was;
    (globalThis as unknown as { __liveFetch: typeof fetch }).__liveFetch = wasLive;
  });

  const c = liveCoach('https://example.test');
  const leads: string[] = [];
  const reply = await c.agent({ heard: 'food?', lang: 'en-IN', brief: { today: '2026-12-26', budgets: [], places: [], months: [], knows: [] }, steps: [] } as never, new AbortController().signal, (text) => {
    leads.push(text);
    c.prefetch?.(text, 'en-IN');
  });
  assert.deepEqual(leads, ['Food has ₹840 left.']);
  assert.ok('answer' in reply);
  await c.speak('Food has ₹840 left. Most went to Swiggy.', 'en-IN');
  // 1 agent + 1 prefetched speak (sentence 1 reused!) + 1 speak (sentence 2) = 2 speaks total, not 3.
  assert.equal(seen.filter((p) => p === '/v1/speak').length, 2);
});
