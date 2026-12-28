import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Tell } from '../core/about.ts';
import type { Screen } from '../core/screen.ts';
import type { Spend } from '../core/types.ts';
import type { Closer, Picked, Question, Reply } from './wire.ts';
import type { Ctx, Shown } from './talk.ts';

const server = { mode: 'live', standIn: false, asked: [] as Question[], rows: [] as Closer[], reply: async (_: Question): Promise<Reply> => ({ by: 'phone' }), picked: { rows: [], title: '' } as Picked };
Object.assign(globalThis, { server });
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '../services/coach.ts': 'const s = globalThis.server; export const coach = { get mode() { return s.mode; }, standIn: () => s.standIn, hear: async () => "", converse: (q) => { s.asked.push(q); return s.reply(q); }, closer: async (c) => { s.rows.push(c); return s.picked; } };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { answer } = await import('../core/ask.ts');
const { checkTold, converse } = await import('./talk.ts');
const { readScreen } = await import('../services/screenRead.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends } = await import('../core/seed.ts');
const { earlierSpends } = await import('../core/seedEarlier.ts');

const friend: Spend = { id: 'f1', at: '2026-12-20T19:00:00', merchant: 'Fatima Demowala', amount: 9000, categoryId: 'other', source: 'sms', place: { name: 'Fatima Demowala', kind: 'person', by: 'you' } };
const ctx: Ctx = { ledger: { categories: seedCategories, spends: [...earlierSpends, ...seedSpends, friend], skips: [], goal: seedGoal }, lang: 'en-IN', now: new Date(DEMO_NOW), ai: true };
async function ask(heard: string, more: Partial<Ctx> = {}, signal = new AbortController().signal) {
  const shown: Shown[] = [];
  await converse(heard, { ...ctx, ...more }, (x) => shown.push(x), signal);
  return shown;
}
const sureOf = (heard: string) => readScreen(heard, undefined, { categories: seedCategories }, ctx.now).sure;
const UNSURE = 'hmm what about the late zigzag thing';
const total: Screen = { looks: [{ as: 'total', of: { period: 'this_month', budget: 'food' } }] };

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], rows: [], reply: async () => ({ by: 'phone' }), picked: { rows: [], title: '' } }); });

test('without permission or a server the phone answers, once, and nothing is asked', async () => {
  for (const more of [{ ai: false }, { ai: true, mock: true }]) {
    server.mode = 'mock' in more ? 'mock' : 'live';
    const shown = await ask('How much did I spend on food?', more);
    assert.deepEqual([shown.length, shown[0].by, server.asked.length], [1, 'phone', 0]);
    assert.ok(shown[0].say.text && shown[0].say.aloud);
  }
});

test('when the phone isn’t sure it waits for the model, and its own reading is there when the model fails', async () => {
  assert.equal(sureOf(UNSURE), false);
  server.reply = async () => ({ by: 'sarvam', say: 'Food took {total} this month, mostly at dinner.', screen: total });
  const [food] = await ask('food pe kitna gaya, hmm zigzag?');
  assert.deepEqual([food.by, food.screen], ['sarvam', total]);
  assert.match(food.say.text, /^Food took ₹5,160 this month/);
  assert.match(food.say.aloud, /^Food took about five thousand rupees this month/);
  server.reply = async () => { throw new Error('offline'); };
  assert.deepEqual((await ask(UNSURE)).map((x) => x.by), ['phone']);
  // A sentence with a number of its own is dropped, and the picture stays.
  server.reply = async () => ({ by: 'sarvam', say: 'You spent 9000.', screen: total });
  const [own] = await ask('food pe kitna gaya, hmm zigzag?');
  assert.deepEqual(own.screen, total);
  assert.ok(!own.say.text.includes('9000') && own.say.text);
});

test('the wait ends after four seconds, or at once when they move on', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  server.reply = () => new Promise(() => {});
  const slow = ask(UNSURE);
  await new Promise((r) => setImmediate(r));
  t.mock.timers.tick(3900);
  let done = false;
  void slow.then(() => { done = true; });
  await new Promise((r) => setImmediate(r));
  assert.equal(done, false);
  t.mock.timers.tick(200);
  assert.deepEqual((await slow).map((x) => x.by), ['phone']);
  const stop = new AbortController();
  const left = ask(UNSURE, {}, stop.signal);
  await new Promise((r) => setImmediate(r));
  stop.abort();
  assert.deepEqual(await left, []);
});

test('a person goes as a tag, a follow-up keeps it, and the picture has the real name', async () => {
  server.reply = async (q) => ({ by: 'sarvam', screen: { looks: [{ as: 'total', of: { period: 'this_month', names: ['person_1'] } }] }, say: '{' + q.brief.places.find((p) => p.who === 'person_1')!.ref + '} got {total}.' });
  const [a] = await ask('Fatima ko kitna diya, zigzag?');
  assert.equal(server.asked[0].heard, 'person_1 ko kitna diya, zigzag?');
  if (a.screen.looks[0].as !== 'total') assert.fail();
  assert.deepEqual(a.screen.looks[0].of.names, ['Fatima Demowala']);
  assert.equal(a.say.text, 'Fatima Demowala got ₹9,000.');
  await ask('and before that, zigzag?', { last: a.screen });
  assert.ok(JSON.stringify(server.asked[1].last).includes('person_1'));
  // What she said goes back with its slots, which still mean the same, because the month didn't change.
  const said = `{${server.asked[0].brief.places.find((p) => p.who === 'person_1')!.ref}} got {total}.`;
  assert.deepEqual(server.asked[1].before, [{ heard: 'person_1 ko kitna diya, zigzag?', say: said }]);
  assert.equal(server.asked[1].brief.places, server.asked[0].brief.places);
  // A new payment can move every place, so only the words go back.
  await ask('aur, zigzag?', { last: a.screen, ledger: { ...ctx.ledger, spends: [...ctx.ledger.spends, { ...friend, id: 'f2' }] } });
  assert.deepEqual(server.asked[2].before, [{ heard: 'person_1 ko kitna diya, zigzag?' }, { heard: 'and before that, zigzag?' }]);
  await ask('something new, zigzag?');
  assert.equal(server.asked[3].before, undefined);
  assert.ok(!JSON.stringify(server.asked).includes('Fatima'));
});

test('payments go only when the model asks for them, and it picks by number', async () => {
  server.reply = async () => ({ by: 'sarvam', closer: { period: 'this_month' } });
  server.picked = { rows: [0, 2], title: 'Late dinners', say: 'These came to {total}.' };
  const [x] = await ask('kuch ajeeb laga kya zigzag?');
  assert.equal(server.rows.length, 1);
  assert.ok(server.rows[0].rows.length > 20 && server.rows[0].rows.length <= 150);
  assert.ok(x.screen.looks[0].as === 'picked' && x.screen.looks[0].ids.length === 2);
  const sum = server.rows[0].rows.filter((r) => [0, 2].includes(r.n)).reduce((n, r) => n + r.amount, 0);
  assert.ok(x.say.text.includes(sum.toLocaleString('en-IN')), x.say.text);
  for (const bad of [{ rows: [999], title: 'Odd' }, { rows: [0], title: '₹500 on food' }, { rows: [], title: 'None' }]) {
    server.picked = bad;
    assert.equal((await ask('kuch ajeeb laga kya zigzag?'))[0].screen.looks[0].as !== 'picked', true);
  }
});

test('an action needs their words: an amount they said, and no “don’t”', async () => {
  const log = (amount: number): Reply => ({ by: 'sarvam', screen: { looks: [{ as: 'route', route: { kind: 'log', amount, categoryId: 'food' } }] } });
  const acts = async (heard: string) => (await ask(heard)).at(-1)!.screen.looks.some((x) => x.as === 'route' && x.route.kind === 'log' && x.route.amount === 900);
  server.reply = async () => log(900);
  assert.equal(await acts('zigzag khane ke 60 diye'), false);
  assert.equal(await acts('zigzag khane ke 900 nahi diye'), false);
});

test('alone she may use two sentences and no slot, and beside a picture one that points at it', async () => {
  const two = 'SIP means a little goes into savings every month. Small amounts make the habit.';
  server.reply = async () => ({ by: 'sarvam', say: two });
  assert.equal((await ask('SIP zigzag kya hota hai?'))[0].say.text, two);
  server.reply = async () => ({ by: 'sarvam', say: two, screen: total });
  assert.notEqual((await ask('food pe kitna gaya, hmm zigzag?'))[0].say.text, two);
});

test('what they ask about themselves is answered on the phone, and leads to the page that shows it', async () => {
  for (const heard of ['What do you know about me?', 'mere baare mein kya yaad hai?', 'मेरे बारे में क्या पता है?', 'माझ्याबद्दल काय माहीत आहे?']) {
    const shown = await ask(heard);
    assert.deepEqual([shown.length, shown[0].screen.looks, server.asked.length], [1, [{ as: 'route', route: { kind: 'about' } }], 0], heard);
  }
  assert.equal(answer({ kind: 'about' }, ctx.ledger, ctx.now).open, '/about');
});

test('they told it things: each is kept only when they said it, and nothing the phone guessed is done', async () => {
  const told: Tell[] = [{ key: 'bill', subject: 'family', value: { amount: 10000 } }, { key: 'worth', subject: 'gym', value: 'yes' }, { key: 'goal', value: { name: 'Goa', amount: 22000, by: '2027-02-28' } }, { key: 'pay', value: 90000 }, { key: 'worth', subject: 'Netflix', value: 'no' }];
  const heard = 'Ghar par das hazaar jaata hai. February mein Goa, baees hazaar chahiye. Aur gym mat chhedna.';
  assert.deepEqual(checkTold(told, heard, ctx.now, seedCategories), told.slice(0, 3));
  assert.deepEqual(checkTold([{ key: 'splits', subject: 'groceries', value: 4 }, { key: 'splits', subject: 'groceries', value: 7 }], 'I share groceries with three friends', ctx.now, seedCategories).map((t) => t.value), [4]);
  server.reply = async () => ({ by: 'sarvam', told });
  const shown = await ask(heard);
  assert.deepEqual(shown.at(-1)!.told, told.slice(0, 3));
  assert.ok(!shown.at(-1)!.screen.looks.some((x) => x.as === 'route' && ['log', 'move', 'plan', 'quiet'].includes(x.route.kind)));
});

test('a stand-in for Sarvam is waited for longer, and is never called Sarvam', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  server.standIn = true;
  server.reply = () => new Promise((r) => setTimeout(() => r({ by: 'sarvam', screen: total }), 12_000));
  const slow = ask('food pe kitna gaya, hmm zigzag?');
  await new Promise((r) => setImmediate(r));
  t.mock.timers.tick(12_100);
  const [x] = await slow;
  assert.deepEqual([x.screen, x.by], [total, 'phone']);
});
