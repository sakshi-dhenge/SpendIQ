import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Fact } from '../core/about.ts';
import type { Reply } from './agent/types.ts';
import type { ShopJob } from '../core/shopping.ts';
import type { Spend } from '../core/types.ts';

// Everybody here is invented. Each one is somewhere the app could pick them up from.
const NAMES = ['fatima', 'demowala', 'चिंटू', 'chintu', 'thenmozhi', 'smilecraft', 'zoravia', 'asha'];
/** Invented details of a payment. They are for its own page, and none of them may leave the phone. */
const DETAILS = { how: 'netbanking', via: 'Viaquorl', app: 'Appzindle', where: 'Wherrowby', written: 'Writtlemark Holdings', orderId: 'ORD-QX-77' } as const;
const KEPT = Object.values(DETAILS).map((x) => x.toLowerCase());
const NUMBERS = ['9876543210', '98765 43210', '4111111111111111', '123456789012', 'okbank', 'example.com'];

/** What the server says next in a question. */
const replies: Reply[] = [];
/** The form a question is put into. */
let ready: object | undefined;
const sent: { path: string; body: string }[] = [];
const spoken: string[] = [];
const read = async (body: unknown): Promise<string> => body instanceof FormData
  ? (await Promise.all([...body].map(async ([k, v]) => `${k}=${typeof v === 'string' ? v : v.name + '\n' + await v.text()}`))).join('\n')
  : String(body);
const answer = async (url: string, init: { body: unknown }) => {
  sent.push({ path: new URL(url).pathname, body: await read(init.body) });
  if (url.endsWith('/v1/form')) return new Response(JSON.stringify(ready ?? {}));
  if (url.endsWith('/v1/agent')) return new Response(JSON.stringify(replies.shift() ?? { answer: { say: 'Fine.', show: [] } }));
  if (url.endsWith('/v1/search')) return new Response(JSON.stringify({ found: [] }));
  if (url.endsWith('/v1/speak')) return new Response(new Uint8Array([1]));
  if (url.endsWith('/v1/shop')) return new Response(`${JSON.stringify({ type: 'result', result: {} })}\n`);
  return new Response(JSON.stringify({ heard: 'x', places: [], spends: [], rows: [] }));
};
Object.assign(globalThis, { canary: { answer, spoken } });
globalThis.fetch = answer as unknown as typeof fetch;
globalThis.WebSocket = class { constructor(url: string) { sent.push({ path: '/v1/listen', body: decodeURIComponent(url) }); } close() {} } as unknown as typeof WebSocket;
const COACH = 'export const coach = new Proxy({}, { get: (_, k) => globalThis.canary.coach[k] });';
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '../../services/coach.ts': COACH, '../../../services/coach.ts': COACH,
  'expo/fetch': 'export const fetch = (url, init) => globalThis.canary.answer(url, init);',
  '../voice/audio': 'export const playMp3 = async () => ({ stop() {}, done: Promise.resolve() }); export const uploadPart = async () => "the file";',
  './phoneVoice.ts': 'export const phoneVoice = { speak: async (t) => void globalThis.canary.spoken.push(t), hush() {} };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { liveCoach } = await import('../services/live.ts');
const GETS = ['spent', 'received', 'due', 'regular', 'bank', 'free', 'card_bill', 'card_minimum', 'card_new', 'card_owed', 'card_fees', 'budget_limit', 'budget_left', 'goal_saved', 'goal_target', 'goal_left', 'pay', 'usual_month', 'cut_back', 'best_card', 'rule', 'days', 'unknown'];
const { VOICE_NAME } = await import('../i18n/talk.ts');
const { newNames, maskWords, unmask } = await import('./names.ts');
const out = await import('./outbound.ts');
const { DEMO_NOW, seedCategories, seedGoal } = await import('../core/seed.ts');

const NOW = new Date(DEMO_NOW);
let n = 0;
const pay = (merchant: string, extra: Partial<Spend> = {}): Spend => ({ id: `c${++n}`, at: `2026-12-${String(5 + n).padStart(2, '0')}T20:15:00`, merchant, amount: 1000 + n, categoryId: 'other', source: 'sms', ...DETAILS, ...extra });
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

test('nobody in an invented ledger can be found in anything that is sent', async () => {
  const c = liveCoach('https://example.test', 'token', () => ledger);
  const file = { uri: 'x', name: 'x', mime: 'x' };
  await c.hear(file, 'en-IN');
  await c.readDocument(file, 'receipt', seedCategories);
  const { examples } = await import('../core/statement/examples.ts');
  const { preview } = await import('../core/statement/share.ts');
  const page = preview(examples.IDFC, [[640, 240]])!;
  await assert.rejects(c.readDocument(file, 'statement', seedCategories), /preview/);
  await assert.rejects(liveCoach('https://example.test', undefined, () => ledger, () => false).readDocument(page.file, 'statement', []), /off/);
  await c.readDocument(page.file, 'statement', [{ id: 'other', name: 'Fatima' }]);
  assert.match(sent.at(-1)!.body, /payments.pdf[\s\S]*%PDF-[\s\S]*person_1/);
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
    await c.agent(out.requestFor({ heard: out.mask(words, spends, names), lang: 'en-IN', brief: out.briefFor(ledger, facts, NOW, names, words), steps: [] }), new AbortController().signal);
  }
  await c.speak('Swiggy got ₹1,009.', 'en-IN');
  await c.places(out.namesToSort(spends, NOW, new Set(), true));
  assert.deepEqual([...new Set(sent.map((x) => x.path))].sort(), ['/v1/agent', '/v1/answer', '/v1/documents', '/v1/hear', '/v1/listen', '/v1/places', '/v1/purchase', '/v1/shop', '/v1/speak'].sort());
  for (const { path, body } of sent) {
    for (const secret of [...NAMES, ...NUMBERS, ...KEPT]) assert.ok(!body.toLowerCase().includes(secret), `${secret} went to ${path}: ${body}`);
    // Money in paise and other plain numbers aren't text, so only text is looked at.
    assert.ok(!/"[^"{}:,]*\d{6}[^"{}:,]*"/.test(body), `a long number went to ${path}: ${body}`);
  }
});

test('a whole conversation with him, with every tool, says nobody’s name and no digits of an account', async () => {
  const { agentFor, newTalk, noticedNow, openWith } = await import('./agent/run.ts');
  const { useAbout } = await import('../state/about.ts');
  useAbout.setState((s) => ({ book: { ...s.book, facts } }));
  const [balance, bill] = [41237, 18643];
  const told = [{ kind: 'balance', account: 'HDFC Bank ··1234', amount: balance, at: '2026-12-26T08:00:00' }, { kind: 'bill', account: 'SBI Card 82', amount: bill, due: '2027-01-05', at: '2026-12-20T08:00:00' }];
  const l = { ...ledger, told, wishes: [], watches: [], profile: { lang: 'en-IN', monthlyPay: 412345 } } as never;
  const coach = liveCoach('https://example.test', 'token', () => ledger);
  Object.assign((globalThis as unknown as { canary: object }).canary, { coach });
  const looks = ['total', 'split', 'versus', 'list', 'rows', 'months', 'repeats', 'odd', 'forecast'].map((as) => ({ name: 'look', args: { as, period: 'this_month', ...(as === 'split' && { by: 'place' }) } }));
  const states = ['left', 'budget', 'goal', 'bills', 'bank', 'card', 'free', 'saved', 'ways', 'next_month', 'knows', 'did'].map((of) => ({ name: 'status', args: { of, ...(of === 'budget' && { budget: 'food' }) } }));
  const named = ['Fatima Demowala', 'Zoravia', 'person_1', 'Smilecraft'].map((n) => ({ name: 'look', args: { as: 'total', period: 'this_month', names: [n] } }));
  const others = [{ name: 'web', args: { query: 'Fatima Demowala FD rate' } }, { name: 'web', args: { query: 'where to put 23456 rupees' } }, { name: 'web', args: { query: 'SBI one year FD rate' } }, { name: 'shops', args: { kind: 'product', items: [{ query: 'gift for Fatima' }] } },
    { name: 'shops', args: { kind: 'food', items: [{ query: 'biryani' }] } }, { name: 'do', args: { what: 'share', item: 'dinner with Fatima', text: 'x' } }, { name: 'do', args: { what: 'remind', text: 'Pay Fatima', on: '2027-01-03' } }, { name: 'work_out', args: { what: 'sum', sum: '{c1}/2', title: 'Half', unit: 'rupees' } }];
  const people = ['Fatima Demowala', 'person_1', 'Smilecraft', 'all', 'money_in', 'loans', 'dinner with fatima'].flatMap((n) => ['this_month', 'ever'].map((when) => ({ name: 'find', args: { of: [n], when, by: 'place', each: 'yes' } })));
  const topics = ['bank', 'cards', 'bills', 'pay', 'regular', 'budgets', 'goals', 'cut_back', 'loans', 'small_payments', 'best_card'].map((topic) => ({ name: 'read', args: { topic } }));
  const later = [{ name: 'ahead', args: {} }, { name: 'ahead', args: { spend: 1009, what: 'gift for Fatima Demowala' } }, { name: 'month', args: { save: 1009, what: 'Fatima' } }, { name: 'calc', args: { steps: [{ what: 'half for Fatima Demowala', sum: '1009 / 2', unit: 'rupees' }] } }];
  const all = [...looks, ...states, ...named, ...others, ...people, ...topics, ...later].map((x, i) => ({ ...x, id: `c${i + 1}` })) as never[];
  sent.length = 0;
  const talk = newTalk();
  const ctx = { talk, lang: 'en-IN' as const, ai: true, ledger: () => l, now: () => NOW };
  const quiet = { working() {}, show() {} };
  const words = [...SAID, ...Array(Math.max(0, Math.ceil(all.length / 4) - SAID.length)).fill('hmm zigzag then?')];
  for (const [i, heard] of words.entries()) {
    const four = all.slice((i * 4) % all.length, ((i * 4) % all.length) + 4);
    // He quotes a name back, as a tag or, by mistake, as it is.
    const gets = Array.from({ length: 4 }, (_, n) => GETS[(i * 4 + n) % GETS.length]);
    ready = { form: { meant: heard.replace(/Fatima Demowala/g, 'person_1'), goes_on: i > 0, kind: 'fact', how: 'what went to Fatima Demowala', sum: 'p0 - p1', suppose: { spend: 1009, what: 'gift for Fatima Demowala', skip: ['Fatima Demowala'] },
      parts: gets.map((get, n) => ({ id: `p${n}`, get, of: [n % 2 ? 'person_1' : 'Fatima Demowala'], when: 'ever', give: (['each', 'last', 'largest', 'a_month'] as const)[n], about: 'why Fatima Demowala' })) } };
    replies.push({ calls: four.slice(0, 2) }, { calls: four.slice(2) }, { answer: { say: 'person_1 and Fatima Demowala, Fatima.', show: [] } });
    await agentFor(ctx)(heard, quiet, new AbortController().signal);
    replies.length = 0;
  }
  const noticed = noticedNow(ctx);
  if (noticed) await openWith(noticed, ctx);
  await openWith({ id: 'x', title: 'Fatima Demowala takes ₹1,009 tomorrow', note: 'Still using it?', proof: [spends[0].id] }, ctx);
  assert.ok(sent.filter((x) => x.path === '/v1/agent').length > words.length);
  assert.deepEqual(sent.filter((x) => x.path === '/v1/search').map((x) => JSON.parse(x.body)), [{ query: 'SBI one year FD rate', lang: 'en-IN' }]);
  for (const { path, body } of sent) {
    for (const secret of [...NAMES, ...NUMBERS, ...KEPT, '1234']) assert.ok(!body.toLowerCase().includes(secret), `${secret} went to ${path}: ${body}`);
    assert.ok(!/"[^"{}:,]*\d{6}[^"{}:,]*"/.test(body), `a long number went to ${path}: ${body}`);
  }
  // What a person may expect to be there is there, or this test would pass on an empty question.
  const everything = sent.map((x) => x.body).join('\n');
  for (const there of ['Swiggy', 'Quillonix', 'person_1', 'health_1', 'payee_1', '₹1,12,000', '₹41,237']) assert.ok(everything.includes(there), there);
  delete (globalThis as { canary?: { coach?: object } }).canary!.coach;
});

test('the call of the day holds sentences about shops, and none about a person, a clinic or an unknown payee', async () => {
  const { offerFor } = await import('../state/found.ts');
  const c = liveCoach('https://example.test', 'token', () => ledger);
  const none = { muted: [], rests: {}, liked: [] };
  const orders = ['2026-10', '2026-11', '2026-12'].flatMap((month, m) => Array.from({ length: 12 }, (_, i) => pay('Swiggy', { at: `${month}-${String(i * 2 + 1).padStart(2, '0')}T20:15:00`, amount: 300 + m * 200, categoryId: 'food' })));
  const l = { ...ledger, spends: [...orders, ...spends, ...['Fatima Demowala', 'Smilecraft Dental Clinic', 'Zoravia', 'fatima.demo@okbank'].flatMap((x) => [pay(x, { amount: 9000, at: '2026-12-24T10:00:00' }), pay(x, { amount: 9000, at: '2026-12-24T10:01:00' })])],
    categories: [...seedCategories.map((x) => (x.id === 'food' ? { ...x, limit: 3000 } : x)), { ...seedCategories[0], id: 'mine', name: 'Fatima', limit: 10 }],
    visits: Array.from({ length: 9 }, () => ({ pkg: 'in.swiggy.android', at: +NOW - 3_600_000 })), told: [{ kind: 'balance', account: 'HDFC Bank ··1234', amount: 41237, at: '2026-12-26T08:00:00' }], wishes: [], profile: { lang: 'en-IN', monthlyPay: 412345 } } as never;
  sent.length = 0;
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN']) await c.notice!(offerFor({ ...(l as object), profile: { lang, monthlyPay: 412345 } } as never, NOW, none)!.request, new AbortController().signal);
  // Whatever a rule may say one day, a sentence with somebody in it is left out here.
  const say = (line: string) => ({ id: line, line });
  const own = ['Fatima Demowala got ₹9,000', 'चिंटू को ₹500 गए', 'Smilecraft took ₹1,003', 'Zoravia went up by ₹40', 'Paid 123456789012 twice', 'fatima.demo@okbank got ₹40'];
  const out1 = out.dayOut({ facts: [...own, 'Swiggy went up by ₹40'].map((x) => ({ id: x, kind: 'month', title: x, note: 'It was ₹100 and is ₹140 now.' })), hello: own.map(say), asks: [...own, 'How much did I spend on Swiggy?'].map(say), banners: [{ budget: 'food', lines: own.map(say) }], liked: [] }, spends)!;
  assert.deepEqual([out1.request.facts.map((x) => x.line), out1.request.hello, out1.request.asks.map((x) => x.line), out1.request.banners], [['Swiggy went up by ₹40. It was ₹100 and is ₹140 now.'], [], ['How much did I spend on Swiggy?'], []]);
  await c.notice!(out1.request, new AbortController().signal);
  assert.deepEqual([...new Set(sent.map((x) => x.path))], ['/v1/notice']);
  for (const { body } of sent) {
    for (const secret of [...NAMES, ...NUMBERS, ...KEPT, '1234', '41,237', 'opened', 'खोला', 'उघडलं']) assert.ok(!body.toLowerCase().includes(secret), `${secret} went out: ${body}`);
    assert.ok(!/"[^"{}:,]*\d{6}[^"{}:,]*"/.test(body), body);
  }
  assert.ok(sent.every((x) => x.body.includes('Swiggy')) && JSON.parse(sent[0].body).facts.length > 0 && JSON.parse(sent[0].body).banners.length > 0, sent[0].body);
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
  assert.equal(unmask('Person_2 ko kitna diya?', names), 'Rahul Sharma ko kitna diya?');
  // What isn't a name stays, or the question loses its meaning.
  for (const same of ['mummy ko 2000 bheje', '31 ko dosto ke saath dinner, 1200', 'Swiggy pe kitna gaya?', 'why is it more than last month?', 'das hazaar ghar jaata hai', 'raat ko kis pe zyada gaya?', 'खाने पर कितना गया?', 'काल भाजीला 90 दिले',
    'move 500 from shopping to food', 'Can I still go to Goa in February?', 'doctor ko 500 diye', 'Diwali pe kya kya liya?', 'auto ke 60 diye', 'या महिन्यात का वाढला?']) assert.equal(hide(same), same);
  // Our own voice is no person, unless money went to somebody of that name.
  for (const same of [`Hi ${VOICE_NAME}`, `${VOICE_NAME}, Swiggy pe kitna gaya?`, 'चाणक्य, इस महीने कितना खर्च हुआ?']) assert.equal(hide(same), same);
  assert.ok(!hide(`${VOICE_NAME} ko 500 diye`).includes(VOICE_NAME));
  assert.equal(hide('paid 150000 for a bike'), 'paid 1,50,000 for a bike');
});

test('only live.ts talks to our server, and only with what outbound.ts made', () => {
  const src = new URL('../', import.meta.url);
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
  assert.ok(files.length > 100);
  // Gmail and a recording on the web are read by the phone itself, and `coach.ts` asks the server only what mode it is in.
  // `people.ts` gets an invented month from the web demo's own site, and sends nothing with it.
  const may = { fetch: ['services/live.ts', 'services/coach.ts', 'services/gmail.ts', 'voice/audio.web.ts', 'state/people.ts'], server: ['services/coach.ts'], path: ['services/live.ts', 'services/gmail.ts'], cast: ['ai/outbound.ts'] };
  const has = (r: RegExp) => files.filter((f) => r.test(readFileSync(new URL(f, src), 'utf8'))).sort();
  const within = (found: string[], ok: string[]) => assert.deepEqual(found.filter((f) => !ok.includes(f)), []);
  within(has(/\bfetch\(|expo\/fetch|new WebSocket|XMLHttpRequest|sendBeacon|WebSocket as /), may.fetch);
  within(has(/EXPO_PUBLIC_COACH/), may.server);
  within(has(/['"`/]v1\//), may.path);
  within(has(/\bas (?:unknown as )?Out</), may.cast);
});

test('the monthly editor gets fixed captions and figures, never a name, payment, chart or goal label', async () => {
  const { recapOf } = await import('../brain/recap/index.ts');
  const { seedSpends, seedSkips, seedProfile } = await import('../core/seed.ts');
  const recap = recapOf({ ...ledger, spends: [...spends, ...seedSpends], skips: seedSkips, wishes: [], profile: seedProfile }, NOW, 0)!;
  const c = liveCoach('https://example.test', 'token', () => ledger);
  const request = out.recapOut(recap)!;
  assert.ok(request.facts.length >= 5);
  await c.recap!(request, new AbortController().signal);
  const { path, body } = sent.at(-1)!;
  assert.equal(path, '/v1/recap');
  for (const secret of [...NAMES, ...NUMBERS, ...KEPT, 'swiggy', 'running', 'merchant', 'quillonix']) assert.ok(!body.toLowerCase().includes(secret), secret);
  assert.doesNotMatch(body, /@|\p{Nd}{6}/u);
});
