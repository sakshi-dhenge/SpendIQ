import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Fact } from '../core/about.ts';
import type { Screen } from '../core/screen.ts';
import type { ShopJob } from '../core/shopping.ts';
import type { Spend } from '../core/types.ts';

// Everybody here is invented. Each one is somewhere the app could pick them up from.
const NAMES = ['fatima', 'demowala', 'चिंटू', 'chintu', 'thenmozhi', 'smilecraft', 'zoravia', 'asha'];
const NUMBERS = ['9876543210', '98765 43210', '4111111111111111', '123456789012', 'okbank', 'example.com'];

const sent: { path: string; body: string }[] = [];
const spoken: string[] = [];
const read = async (body: unknown): Promise<string> => (body instanceof FormData ? [...body].map(([k, v]) => `${k}=${String(v)}`).join('\n') : String(body));
const answer = async (url: string, init: { body: unknown }) => {
  sent.push({ path: new URL(url).pathname, body: await read(init.body) });
  if (url.endsWith('/v1/speak')) return new Response(new Uint8Array([1]));
  if (url.endsWith('/v1/shop')) return new Response(`${JSON.stringify({ type: 'result', result: {} })}\n`);
  return new Response(JSON.stringify({ heard: 'x', places: [], spends: [], rows: [] }));
};
Object.assign(globalThis, { canary: { answer, spoken } });
globalThis.fetch = answer as unknown as typeof fetch;
globalThis.WebSocket = class { constructor(url: string) { sent.push({ path: '/v1/listen', body: decodeURIComponent(url) }); } close() {} } as unknown as typeof WebSocket;
const STUB: Record<string, string> = {
  'expo/fetch': 'export const fetch = (url, init) => globalThis.canary.answer(url, init);',
  '../voice/audio': 'export const playMp3 = async () => ({ stop() {}, done: Promise.resolve() }); export const uploadPart = async () => "the file";',
  './phoneVoice.ts': 'export const phoneVoice = { speak: async (t) => void globalThis.canary.spoken.push(t), hush() {} };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { liveCoach } = await import('../services/live.ts');
const { VOICE_NAME } = await import('../i18n/talk.ts');
const { newNames, maskWords, unmask } = await import('./names.ts');
const out = await import('./outbound.ts');
const { DEMO_NOW, seedCategories, seedGoal } = await import('../core/seed.ts');

const NOW = new Date(DEMO_NOW);
let n = 0;
const pay = (merchant: string, extra: Partial<Spend> = {}): Spend => ({ id: `c${++n}`, at: `2026-12-${String(5 + n).padStart(2, '0')}T20:15:00`, merchant, amount: 1000 + n, categoryId: 'other', source: 'sms', ...extra });
const spends = [
  pay('Fatima Demowala'), pay('FATIMA DEMOWALA', { ref: '123456789012', card: true }), pay('Smilecraft Dental Clinic', { card: true }), pay('fatima.demo@okbank'), pay('9876543210@okbank'),
  pay('Zoravia'), pay('UPI/P2A/123456789012/Fatima Demowala/okbank'), pay('चिंटू', { source: 'voice', place: { name: 'चिंटू', kind: 'person', by: 'you' } }),
  pay('Swiggy', { categoryId: 'food' }), pay('Quillonix', { card: true }), pay('Pooja Tailor'),
];
const ledger = { categories: seedCategories, spends, skips: [], goal: { ...seedGoal, name: 'Trip with Fatima' } };
const facts = [
  { key: 'worth', subject: 'dinner with Fatima', value: 'no' }, { key: 'goalWhy', value: 'with Fatima' }, { key: 'pay', value: 412345 }, { key: 'bill', subject: 'rent', value: { amount: 112000, day: 3 } },
].map((f) => ({ ...f, from: 'said', sure: 1, at: DEMO_NOW })) as Fact[];
const SAID = [
  'Fatima ko kitna diya?', 'चिंटू को 500 दिए', 'Paid 500 to Thenmozhi', 'Chintu ko 300 diye', 'Smilecraft pe kitna gaya?', 'Zoravia pe kitna gaya?', 'My name is Asha', 'send 200 to fatima.demo@okbank',
  'mail asha@example.com', 'call 9876543210', 'call 98765 43210', 'card 4111 1111 1111 1111 ka bill', 'account 123456789012 se 500 gaye', 'dinner with Fatima, 1200',
];
const last: Screen = { looks: [{ as: 'split', of: { period: 'this_month', names: ['Fatima Demowala', 'Zoravia', 'Thenmozhi'], without: ['Smilecraft Dental Clinic'] }, by: 'place' }, { as: 'route', route: { kind: 'log', amount: 500, item: 'Chintu' } }, { as: 'picked', title: 'Fatima', ids: ['c1'] }] };

test('nobody in an invented ledger can be found in anything that is sent', async () => {
  const c = liveCoach('https://example.test', 'token', () => ledger);
  const { signal } = new AbortController();
  const file = { uri: 'x', name: 'x', mime: 'x' };
  await c.hear(file, 'en-IN');
  await c.readDocument(file, 'receipt', seedCategories);
  const { terms } = Object.fromEntries(sent[0].body.split('\n').map((x) => x.split('=')));
  assert.deepEqual(JSON.parse(terms), ['Food', 'Shopping', 'Groceries', 'Travel', 'Swiggy', 'Quillonix']);
  c.listen!('en-IN', { ready() {}, words() {}, closed() {} }).cancel();
  const packs = { usualPacks: { 'fatima milk': { amount: 1, unit: 'pc' as const } } };
  for (const words of SAID) {
    const names = newNames();
    await c.understand(words, 'en-IN', seedCategories);
    await c.answer(words, 'hi-IN', 'goal');
    await c.shop({ kind: 'text', text: words }, 'en-IN', packs);
    await c.shop({ kind: 'job', job: { kind: 'find_product', items: [{ query: words }], limit: { paise: 200000, inclusive: true } } as ShopJob }, 'en-IN', packs);
    await c.speak(words, 'en-IN');
    const heard = out.mask(words, spends, names);
    await c.converse(out.questionFor(heard, 'en-IN', out.briefFor(ledger, facts, NOW, names, words), out.screenFor(last, spends, names), [{ heard: out.mask('Thenmozhi ko 500 diye', spends, names), say: '{p1} got {p1.now}.' }]), signal);
    await c.closer(out.closerFor(heard, 'en-IN', out.rowsFor({ period: 'this_month' }, ledger, NOW, names).rows), signal);
  }
  await c.speak('Swiggy got ₹1,009.', 'en-IN');
  await c.places(out.namesToSort(spends, NOW, new Set(), true));
  await c.advise(out.sheetOut({ v: 1, lang: 'en-IN', month: { part: 'late', spent: 75, saving_for_a_goal: true }, budgets: [], places: [], habits: [], ways: [] }));
  assert.deepEqual([...new Set(sent.map((x) => x.path))].sort(), ['/v1/advise', '/v1/answer', '/v1/closer', '/v1/converse', '/v1/documents', '/v1/hear', '/v1/listen', '/v1/places', '/v1/purchase', '/v1/shop', '/v1/speak'].sort());
  for (const { path, body } of sent) {
    for (const secret of [...NAMES, ...NUMBERS]) assert.ok(!body.toLowerCase().includes(secret), `${secret} went to ${path}: ${body}`);
    // Money in paise and other plain numbers aren't text, so only text is looked at.
    assert.ok(!/"[^"{}:,]*\d{6}[^"{}:,]*"/.test(body), `a long number went to ${path}: ${body}`);
  }
  // What a person may expect to be there is there, or this test would pass on an empty question.
  const question = sent.find((x) => x.path === '/v1/converse')!.body;
  for (const there of ['Swiggy', 'Quillonix', 'person_1', 'health_1', 'payee_1', '₹1,12,000']) assert.ok(question.includes(there), there);
  assert.ok(!question.includes('412345') && !question.includes('4,12,345'), 'pay stays here');
});

test('a line that names somebody is read by the phone', async () => {
  const c = liveCoach('https://example.test', undefined, () => ledger);
  [sent.length, spoken.length] = [0, 0];
  for (const line of ['Fatima Demowala got the most.', 'सबसे ज़्यादा चिंटू को गया।', 'Smilecraft Dental Clinic, ₹1,003.']) await c.speak(line, 'en-IN');
  assert.deepEqual([sent.length, spoken.length], [0, 3]);
  // Nobody in the payments has this name, and the question it was in is what told us.
  maskWords('Kuzhali ko kitna diya?', spends, newNames());
  await c.speak('I don’t see any payment for Kuzhali.', 'en-IN');
  assert.deepEqual([sent.length, spoken.length], [0, 4]);
  await c.speak('Swiggy got the most.', 'en-IN');
  assert.deepEqual([sent.length, spoken.length], [1, 4]);
});

test('names are hidden in the words, stay the same for a conversation, and come back', () => {
  const names = newNames();
  const hide = (s: string) => maskWords(s, spends, names);
  assert.equal(hide('Fatima ko kitna diya?'), 'person_1 ko kitna diya?');
  assert.equal(hide('फातिमा को कितना दिया?'), 'person_1 को कितना दिया?');
  assert.equal(hide('Aur Rahul Sharma ko?'), 'Aur person_2 ko?');
  assert.equal(hide('And Fatima last month?'), 'And person_1 last month?');
  assert.deepEqual(unmask({ names: ['person_1', 'person_2'] }, names), { names: ['Fatima Demowala', 'Rahul Sharma'] });
  // What isn't a name stays, or the question loses its meaning.
  for (const same of ['mummy ko 2000 bheje', '31 ko dosto ke saath dinner, 1200', 'Swiggy pe kitna gaya?', 'why is it more than last month?', 'das hazaar ghar jaata hai', 'raat ko kis pe zyada gaya?', 'खाने पर कितना गया?', 'काल भाजीला 90 दिले',
    'move 500 from shopping to food', 'Can I still go to Goa in February?', 'doctor ko 500 diye', 'Diwali pe kya kya liya?', 'auto ke 60 diye', 'या महिन्यात का वाढला?']) assert.equal(hide(same), same);
  // Our own voice is no person, unless money went to somebody of that name.
  for (const same of [`Hi ${VOICE_NAME}`, `${VOICE_NAME}, Swiggy pe kitna gaya?`]) assert.equal(hide(same), same);
  assert.ok(!hide(`${VOICE_NAME} ko 500 diye`).includes(VOICE_NAME));
  assert.equal(hide('paid 150000 for a bike'), 'paid 1,50,000 for a bike');
});

test('only live.ts talks to our server, and only with what outbound.ts made', () => {
  const src = new URL('../', import.meta.url);
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 100);
  // Gmail and a recording on the web are read by the phone itself, and `coach.ts` asks the server only what mode it is in.
  const may = { fetch: ['services/live.ts', 'services/coach.ts', 'services/gmail.ts', 'voice/audio.web.ts'], server: ['services/coach.ts'], path: ['services/live.ts', 'services/gmail.ts'], cast: ['ai/outbound.ts'] };
  const has = (r: RegExp) => files.filter((f) => r.test(readFileSync(new URL(f, src), 'utf8'))).sort();
  const within = (found: string[], ok: string[]) => assert.deepEqual(found.filter((f) => !ok.includes(f)), []);
  within(has(/\bfetch\(|expo\/fetch|new WebSocket|XMLHttpRequest|sendBeacon|WebSocket as /), may.fetch);
  within(has(/EXPO_PUBLIC_COACH/), may.server);
  within(has(/['"`/]v1\//), may.path);
  within(has(/\bas (?:unknown as )?Out</), may.cast);
});
