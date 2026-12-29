import assert from 'node:assert/strict';
import { test } from 'node:test';
import { brief } from '../evals/brief.ts';
import { type Charge, dailyBudget, dailyLimit, leasedCharge } from '../src/limit.ts';
import { Sarvam } from '../src/sarvam.ts';
import { readSettings } from '../src/settings.ts';
import { clip, liveApp, makeApp, pdf, post, reply, type Reply, speak } from './helpers.ts';

const chat = '/v2/chat/completions';
const prism = '/v2/systemone';
const extract = '/doc-ai/v1/job/extract';
const busy = () => reply({ error: { code: 'internal_server_error' } }, 500);
const words = (content: unknown) => reply({ choices: [{ message: { content: JSON.stringify(content) } }] });
const noReply = reply({ choices: [{ message: {} }] });
const json = (path: string, body: unknown): [string, RequestInit] => [path, { method: 'POST', body: JSON.stringify(body), headers: { 'content-type': 'application/json' } }];
const ask = json('/v1/agent', { heard: 'How much on food?', lang: 'en-IN', brief, steps: [] });
const payments = { rows: [{ date: '24 Dec 2026', payee: 'Swiggy', debit: 412 }] };

const script = (): Record<string, Reply | Reply[]> => ({
  '/speech-to-text': [busy(), reply({ transcript: 'tea' })],
  // An unsure category sends the purchase on to Prism.
  [chat]: [words({ item: 'Tea', amount: 0, amount_words: '', category: 'unsure' }), noReply],
  [prism]: reply({ answers: {} }),
  '/text-to-speech/stream': [busy(), new Response('mp3')],
  [extract]: [busy(), reply({ job_id: 'j' })],
  '/doc-ai/v1/job/j/status': reply({ status: 'completed' }),
  '/doc-ai/v1/job/j/results': reply({ status: 'completed', result: payments, annotations: {} }),
});

/** Every way in that can reach Sarvam. */
async function everything(app: ReturnType<typeof makeApp>) {
  const answers = [
    await post(app, '/v1/purchase', { text: 'tea' }),
    await post(app, '/v1/hear', { audio: clip() }),
    await speak(app, { text: 'hello', lang: 'en-IN' }),
    await post(app, '/v1/documents', { kind: 'statement', file: await pdf(2) }),
    await app.request(...ask),
    await post(app, '/v1/answer', { text: 'a bike', asked: 'goal' }),
    await app.request(...json('/v1/places', { names: ['Item'] })),
    await app.request(...json('/v1/story', { lang: 'en-IN', lines: ['Food took the most.', 'Cabs came next.', 'Goa is closer now.'] })),
    await app.request(...json('/v1/notice', { through: 5, tables: [['Swiggy', 'food_app', 'all', [1, 1, 1], [1, 1, 1], [1, 1, 1]]], said: [], useful: [], ignored: [], resting: [] })),
  ];
  return answers.map((r) => r.status);
}

test('every call to Sarvam is counted before it leaves, with retries, repairs and what follows', async () => {
  const log: string[] = [];
  const steps = Object.fromEntries(Object.entries(script()).map(([path, replies]) => {
    const list = [replies].flat() as Response[];
    let n = 0;
    return [path, () => { log.push(path); return list[Math.min(n++, list.length - 1)].clone(); }];
  }));
  const live = liveApp(steps, (paise) => { assert.ok(Number.isSafeInteger(paise) && paise > 0); log.push('paid'); return true; });
  const statuses = await everything(live.app);
  assert.deepEqual(statuses.slice(0, 4), [200, 200, 200, 200]);
  const billed = log.filter((x) => !/\/job\/j\//.test(x));
  let documents = 0;
  for (const [i, path] of billed.entries()) {
    if (path === 'paid') continue;
    // The second try at a document carries the first one's key, so Sarvam takes it for the same job.
    const again = path === extract && documents++ > 0;
    assert.equal(billed[i - 1] === 'paid', !again, `${path} was ${again ? 'paid twice' : 'not paid'}`);
  }
  for (const path of ['/speech-to-text', '/text-to-speech/stream', extract, prism]) assert.equal(live.to(path).length, 2, path);
  assert.ok(live.to(chat).length >= 8);
});

test('what is counted follows the price list', async () => {
  const paid: number[] = [];
  const cost = async (run: (app: ReturnType<typeof makeApp>) => Response | Promise<Response>, answers: Record<string, Reply>) => {
    paid.length = 0;
    await run(liveApp(answers, (n) => !!paid.push(n)).app);
    return [...paid];
  };
  assert.deepEqual(await cost((app) => post(app, '/v1/hear', { audio: clip() }), { '/speech-to-text': reply({ transcript: 'tea' }) }), [25]);
  assert.deepEqual(await cost((app) => speak(app, { text: 'a'.repeat(600), lang: 'en-IN' }), { '/text-to-speech/stream': new Response('mp3') }), [120]);
  const charge: Charge = (n) => !!paid.push(n);
  const sarvam = new Sarvam('', { charge, fetch: async () => reply({ job_id: 'j' }) });
  const document = { schema: {}, instructions: '' };
  paid.length = 0;
  for (const [mime, pages, mode] of [['application/pdf', 2, 'advanced'], ['application/pdf', undefined, 'advanced'], ['image/png', undefined, 'basic']] as const) {
    await sarvam.extract({ data: new Uint8Array(1), mime, pages }, { ...document, mode });
  }
  assert.deepEqual(paid, [500, 3750, 100]);
  // The fixed part is about 8,200 tokens and the answer at most 1,400, so near 12 paise and never the whole prompt at a token a byte.
  const [first] = await cost(async (app) => app.request(...ask), { [chat]: noReply });
  assert.ok(first >= 10 && first <= 16, String(first));
});

test('calls made at the same moment cannot pass the limit together', async () => {
  const spend = dailyLimit(100);
  let taken = 0;
  // As on Cloudflare, where the count lives somewhere else and takes a moment to answer.
  const live = liveApp({ '/speech-to-text': reply({ transcript: 'tea' }) }, async (n) => {
    await new Promise((done) => setTimeout(done, Math.random() * 5));
    const ok = spend(n);
    if (ok) taken += n;
    return ok;
  });
  const statuses = await Promise.all(Array.from({ length: 30 }, async () => (await post(live.app, '/v1/hear', { audio: clip() })).status));
  assert.equal(taken, 100);
  assert.equal(statuses.filter((s) => s === 200).length, 4);
  assert.equal(statuses.filter((s) => s === 429).length, 26);
  assert.equal(live.sent.length, 4);
});

test('at zero nothing leaves, and the app gets an answer of its own or a refusal it does not retry', async (t) => {
  const settings = readSettings({ SARVAM_MODE: 'live', SARVAM_API_KEY: 'fake', SARVAM_SEARCH_AGENT: 'fake', SERPAPI_API_KEY: 'fake', SHOP_LOCATION: '12.97,77.59', DAILY_RUPEES: '0' });
  const out = t.mock.method(globalThis, 'fetch', async () => { throw new Error('This would have cost money'); });
  let opened = 0;
  const app = makeApp({ settings, listen: async () => { opened++; return new Response(); } });
  assert.deepEqual(await everything(app), [200, 429, 429, 429, 429, 200, 429, 200, 429]);
  assert.equal((await app.request('/v1/listen', { headers: { upgrade: 'websocket' } })).status, 429);
  assert.equal((await app.request(...json('/v1/search', { query: 'India money rules', lang: 'en-IN' }))).status, 200);
  const shoes = new FormData();
  shoes.set('lang', 'en-IN');
  shoes.set('text', 'black shoes size 9');
  assert.equal((await app.request('/v1/shop', { method: 'POST', body: shoes })).status, 200);
  assert.equal((await (await app.request(...ask)).json()).retryable, false);
  assert.equal(opened, 0);
  assert.equal(out.mock.callCount(), 0);
});

test('the limit is in rupees, may have paise, and is never read from a mistake', () => {
  assert.equal(readSettings({}).dailyLimit, 5000);
  assert.equal(readSettings({ DAILY_RUPEES: '0.25' }).dailyLimit, 25);
  assert.equal(readSettings({ DAILY_RUPEES: '0' }).dailyLimit, 0);
  for (const DAILY_RUPEES of ['-1', '₹50', 'x']) assert.throws(() => readSettings({ DAILY_RUPEES }));
  assert.equal(dailyLimit(100)(Number.NaN), false);
});

test('leased budget serves warm calls without remote hops and caps cold exhaustion to at most one call', async () => {
  let day = '2026-12-29';
  let remoteCalls = 0;
  const budget = dailyBudget(1000, undefined, () => day);
  const charge = leasedCharge(1000, async (cost, want) => {
    remoteCalls++;
    await new Promise((r) => setTimeout(r, 2));
    return budget(cost, want);
  }, () => day);
  const live = liveApp({ '/speech-to-text': reply({ transcript: 'tea' }) }, charge);

  // The first call takes 100 paise, and the next three of 25 use it without asking again.
  for (let i = 0; i < 4; i++) assert.equal((await post(live.app, '/v1/hear', { audio: clip() })).status, 200);
  assert.equal(remoteCalls, 1);

  // Drain the rest of the ₹10 (1000 paise) budget; once inside the last ₹5, every call checks strictly.
  let ok = 4;
  for (let i = 0; i < 40; i++) if ((await post(live.app, '/v1/hear', { audio: clip() })).status === 200) ok++;
  assert.equal(ok, 40); // 40 * 25 = 1000 paise exact ceiling

  // Fresh cold isolate hitting an already-exhausted remote budget under 30 concurrent calls: at most 1 call reaches upstream.
  const empty = dailyBudget(0, undefined, () => day);
  const cold = leasedCharge(5000, async (cost, want) => {
    await new Promise((r) => setTimeout(r, 5));
    return empty(cost, want);
  }, () => day);
  let upstreamSeen = 0;
  const coldApp = liveApp({
    '/speech-to-text': () => {
      upstreamSeen++;
      return new Promise((resolve) => setTimeout(() => resolve(reply({ transcript: 'tea' })), 30));
    },
  }, cold);
  const statuses = await Promise.all(Array.from({ length: 30 }, async () => (await post(coldApp.app, '/v1/hear', { audio: clip() })).status));
  assert.ok(statuses.every((s) => s === 429));
  assert.ok(upstreamSeen <= 1, `expected at most 1 speculative call, saw ${upstreamSeen}`);

  // Next UTC day resets exhausted state.
  day = '2026-12-30';
  assert.equal((await post(live.app, '/v1/hear', { audio: clip() })).status, 200);
});
