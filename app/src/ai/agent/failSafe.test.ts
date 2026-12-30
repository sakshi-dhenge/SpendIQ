import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import { BANK, FOOD, ready, says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import type { World } from './context.ts';
import type { Prepared, Reply, Turn } from './types.ts';
import type { Spend } from '../../core/types.ts';

const { agentFor, newTalk, openWith, spokenOf } = await import('./run.ts');
const { TOOL } = await import('./tools/index.ts');
const { evidence } = await import('./evidence.ts');
const { judge, broken, amountsOf } = await import('./proof.ts');
const { meaning } = await import('./switch.ts');
const { numbersOf } = await import('./numbers.ts');

/** Every step on the way to an answer is broken here on purpose. Whatever breaks, no wrong amount may reach them. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [], prepare: undefined }); console.warn = () => {}; });
type Phone = { l: World; now: Date; talk: ReturnType<typeof newTalk>; lang: 'en-IN' | 'hi-IN' | 'mr-IN' | 'ta-IN' };
const phone = (more: Partial<Phone> = {}): Phone => ({ l: sample, now: SAMPLE_NOW, talk: newTalk(), lang: 'en-IN', ...more });
const ask = async (heard: string, p: Phone, spoken = false): Promise<Turn> => (await watch((on, s) => agentFor({ talk: p.talk, lang: p.lang, ai: true, ledger: () => p.l, now: () => p.now })(heard, on, s, spoken))).turn;
/** Held against the ledger from outside, with nothing that this conversation claims. */
function safeFor(turn: Turn, p: Phone, heard: string, why: string) {
  const text = [turn.say, ...turn.cards.map((c) => (c.is === 'done' ? c.line : ''))].join('\n');
  assert.ok(turn.say || turn.cards.length, `${why}: something is always said`);
  assert.ok(!broken(text), `${why}: ${text}`);
  const talk = newTalk();
  const given = numbersOf([heard]);
  const ran = turn.cards.concat(turn.basis ?? []).flatMap((c) => (c.is === 'look' && c.look.as !== 'sum' ? [{ call: { id: c.id, name: 'look' as const, args: {} }, made: { text: '', card: c }, said: { id: c.id, text: '' } }] : []));
  const proof = evidence({ l: p.l, now: p.now, talk, ran, given });
  const own = turn.by === 'phone' ? { ours: true as const, given: new Set([...given, ...amountsOf(turn.say).map((x) => x.value)]) } : {};
  assert.deepEqual(judge(turn.say, { ...proof, ...own }, `${turn.say} ${heard}`).bad.map((x) => x.why), [], `${why}: ${turn.say}`);
}
const pay = (id: string, at: string, merchant: string, amount: number, categoryId: string): Spend => ({ id, at, merchant, amount, categoryId, source: 'sms' });

const LIES: [what: string, heard: string, looks: Prepared['looks'], say: string, amount: RegExp][] = [
  ['a wrong figure', 'how much did I spend on food?', [FOOD], 'Food took ₹7,431 this month.', /7,431/],
  ['two added up', 'how much is in my bank?', [BANK], 'You have ₹46,461 with your bank and what is free.', /46,461/],
  ['a round guess', 'how much is in my bank?', [BANK], 'You have about ₹35,000 in the bank.', /35,000/],
  ['in Hindi', 'बैंक में कितने पैसे हैं?', [BANK], 'बैंक में ₹7,431 हैं।', /7,431/],
  ['in Hindi with English letters', 'bank mein kitne paise hain?', [BANK], 'Bank mein ₹7,431 hain.', /7,431/],
  ['in Marathi', 'बँकेत किती पैसे आहेत?', [BANK], 'बँकेत ₹7,431 आहेत.', /7,431/],
];
test('an amount that stands nowhere never gets out, when the second try is as wrong, fails or never comes', async () => {
  for (const [what, heard, looks, say, lie] of LIES) for (const [then, second] of [['the same again', says(say, ['c1'])], ['a lost connection', new Error('lost')], ['nothing in it', says('')], ['no answer and no call', { calls: [] } as unknown as Reply]] as const) {
    const p = phone();
    ready(heard, looks);
    server.asked = []; server.replies = [says(say, ['c1']), second];
    const turn = await ask(heard, p);
    assert.doesNotMatch(turn.say.replace(/\n/g, ' '), lie, `${what}, then ${then}: ${turn.say}`);
    safeFor(turn, p, heard, `${what}, then ${then}`);
    assert.equal(server.asked.length, 2, `${what} is asked once more`);
    assert.match(server.asked[1].steps.at(-1)!.results[0].text, /^You answered/);
  }
});
test('one amount nobody can prove doesn’t take the advice with it', async () => {
  const say = 'Cook at home twice a week and plan the meals on Sunday. That would save you ₹7,777 a month. Start with dal and rice, which are quick.';
  server.replies = [says(say), says(say)];
  const turn = await ask('any tips to eat healthier for less?', phone());
  assert.doesNotMatch(turn.say, /7,777/);
  assert.match(turn.say, /plan the meals on Sunday/);
  assert.match(turn.say, /dal and rice/);
});
test('a figure that is missing or isn’t a number is never read out', async () => {
  const bad = [NaN, null, undefined, Infinity];
  for (const amount of bad) for (const l of [
    { ...sample, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-26T09:00:00', amount }] },
    { ...sample, spends: [...sample.spends, pay('odd', '2026-12-25T10:00:00', 'Demo Shop', amount as number, 'food')] },
    { ...sample, goal: { ...sample.goal, target: amount } },
    { ...sample, categories: sample.categories.map((c) => ({ ...c, limit: amount as number })) },
  ] as unknown as World[]) for (const heard of ['how much is in my bank?', 'how much did I spend on food?', 'how is my goal going?', 'how much is left?']) {
    server.replies = [says('You have ₹NaN left.'), says('You have ₹undefined left.')];
    const turn = await ask(heard, phone({ l }));
    assert.ok(!broken([turn.say, ...turn.cards.flatMap((c) => (c.is === 'answer' ? [c.a.headline, c.a.text] : []))].join(' ; ')), `${amount}, ${heard}: ${turn.say}`);
  }
});
test('a tool that throws, or a ledger that can’t be read, ends in a plain sentence', async () => {
  const { run } = TOOL.status;
  try {
    TOOL.status.run = async () => { throw new Error('broken'); };
    for (const heard of ['how much is in my bank?', 'how much is left in food?', 'can I save more?']) {
      server.replies = [says('You have ₹9,999 there.'), says('You have ₹9,999 there.')];
      const p = phone();
      const turn = await ask(heard, p);
      assert.doesNotMatch(turn.say, /9,999/);
      safeFor(turn, p, heard, 'a tool threw');
    }
  } finally { TOOL.status.run = run; }
  let reads = 0;
  const once = { talk: newTalk(), lang: 'en-IN' as const, ai: true, now: () => SAMPLE_NOW, ledger: () => { if (++reads > 2) throw new Error('gone'); return sample; } };
  server.replies = [says('You have ₹8,460 in the bank.')];
  const { turn } = await watch((on, s) => agentFor(once)('how much is in my bank?', on, s));
  assert.ok(turn.say);
  assert.doesNotMatch(turn.say, /₹/);
});
/** Lets the clock run ahead while everything else goes on as usual. */
async function ahead<T>(t: TestContext, run: Promise<T>, most: number): Promise<{ made: T; took: number }> {
  let made: { made: T } | undefined;
  void run.then((x) => { made = { made: x }; });
  let took = 0;
  for (; took <= most && !made; took += 250) { for (let i = 0; i < 5; i++) await new Promise((go) => setImmediate(go)); if (!made) t.mock.timers.tick(250); }
  assert.ok(made, `nothing after ${most / 1000} s`);
  return { ...made, took };
}
test('a reply that never comes ends in time, with the phone’s own figure', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  const never = () => new Promise<Reply>(() => {});
  const late = (ms: number, r: Reply) => () => new Promise<Reply>((go) => setTimeout(() => go(r), ms));
  const heard = 'how much did I spend on food?';
  for (const replies of [[never], [late(13_000, says('Food took ₹7,431 this month.')), never]]) {
    ready(heard, [FOOD]);
    server.replies = replies;
    const { made, took } = await ahead(t, ask(heard, phone()), 30_000);
    assert.match(made.say, /₹5,160/);
    assert.doesNotMatch(made.say, /7,431/);
    assert.ok(took <= 15_000, `${took}`);
  }
});
test('an answer in another language is held to the same figures', async () => {
  for (const [lang, heard, say] of [['en-IN', 'how much is in my bank?', 'வங்கியில் ₹8,460 உள்ளது.'], ['ta-IN', 'வங்கியில் எவ்வளவு பணம் இருக்கிறது?', 'வங்கியில் ₹8,460 உள்ளது.'], ['hi-IN', 'बैंक में कितने पैसे हैं?', 'You have ₹8,460 in the bank.']] as const) {
    server.asked = []; server.replies = [says(say), says(say)];
    const turn = await ask(heard, phone({ lang }));
    assert.doesNotMatch(turn.say, /8,460/, `${lang}: ${turn.say}`);
  }
});
test('while it streams in, the voice is only made ready for a sentence that holds', async () => {
  server.lead = 'You have ₹8,460 in the bank.'; server.replies = [says('You have ₹32,730 in the bank.')];
  await ask('how much is in my bank?', phone(), true);
  assert.deepEqual(server.voiced, []);
  server.lead = 'You have ₹32,730 in the bank.'; server.replies = [says('You have ₹32,730 in the bank.')];
  await ask('how much is in my bank?', phone(), true);
  assert.deepEqual(server.voiced, ['You have ₹32,730 in the bank.']);
});
test('a question to tap has no amount that stands nowhere', async () => {
  ready('How much is in my bank?', [BANK]);
  server.replies = [says('You have ₹32,730 in the bank.', [], { next: ['What can I do with ₹7,777 in my bank?', 'What is due on 5 January?'] })];
  assert.deepEqual((await ask('how much is in my bank?', phone())).next, ['What is due on 5 January?']);
});
test('a figure the phone told that is another one now is told to him before he answers', async () => {
  const p = phone();
  await watch((on, s) => agentFor({ talk: p.talk, lang: p.lang, ai: false, ledger: () => p.l, now: () => p.now })('how much is in my bank?', on, s));
  p.l = { ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount: t.amount - 5000 } : t)) } as World;
  ready('How much is in my bank?', [BANK]);
  server.replies = [says('You have ₹27,730 in the bank.')];
  assert.match((await ask('how much is in my bank?', p)).say, /27,730/);
  assert.match(server.asked[0].brief.knows.join(' '), /Earlier you said ₹32,730\. Now .*₹27,730/);
});
test('while bank emails are being read no balance is told, whoever says it', async () => {
  const l = { ...sample, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-20T09:00:00', amount: 9000, early: true }] } as unknown as World;
  server.replies = [says('You have ₹9,000 in the bank.'), says('You have ₹9,000 in the bank.')];
  const turn = await ask('how much is in my bank?', phone({ l }));
  assert.doesNotMatch(turn.say, /₹/);
  assert.ok(turn.say.length > 20);
});
test('what the phone opens with is held as well', async () => {
  for (const title of ['You have ₹NaN left', 'Your bank balance is ₹8,460']) {
    const turn = await openWith({ id: 'x', title, note: '', proof: [], next: [] } as never, { talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => sample, now: () => SAMPLE_NOW });
    assert.doesNotMatch(turn!.say, /NaN|8,460/);
    assert.doesNotMatch(spokenOf(turn!), /NaN|8,460/);
  }
});
test('with the switch off he still answers', async () => {
  meaning.on = false;
  try {
    ready('How much is in my bank?', [BANK]);
    server.replies = [says('You have ₹32,730 in the bank.')];
    assert.equal((await ask('how much is in my bank?', phone())).say, 'You have ₹32,730 in the bank.');
  } finally { meaning.on = true; }
});
