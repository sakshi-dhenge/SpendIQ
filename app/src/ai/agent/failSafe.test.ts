import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import { calls, says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, people, sample } from './people.ts';
import type { World } from './context.ts';
import type { Reply, Turn } from './types.ts';
import type { Spend } from '../../core/types.ts';

const { agentFor, newTalk, openWith, spokenOf } = await import('./run.ts');
const { TOOL } = await import('./tools/index.ts');
const { evidence } = await import('./evidence.ts');
const { judge, broken, amountsOf } = await import('./proof.ts');
const { meaning } = await import('./switch.ts');
const { numbersOf } = await import('./numbers.ts');

/** Every step on the way to an answer is broken here on purpose. Whatever breaks, no wrong amount may reach them. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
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

const LIES: [what: string, heard: string, say: string, amount: RegExp][] = [
  ['a wrong figure', 'how much did I spend on food?', 'Food took ₹7,431 this month.', /7,431/],
  ['a wrong meaning', 'how much is in my bank?', 'You have ₹8,460 in the bank.', /8,460/],
  ['a wrong meaning of a bill', 'how much is my card bill?', 'Your card bill is only ₹320.', /₹320\b(?!.*minimum)/],
  ['a wrong period', 'how much did I spend on food?', 'Food took ₹5,160 last month.', /5,160 last/],
  ['a wrong account', 'how much is in my bank?', 'Your HDFC account has ₹13,731.', /HDFC.*13,731/],
  ['a wrong budget', 'how much is left in travel?', '₹900 is left in Travel.', /₹900/],
  ['two added up', 'how much is in my bank?', 'You have ₹46,461 with your bank and what is free.', /46,461/],
  ['a round guess', 'how much is in my bank?', 'You have about ₹35,000 in the bank.', /35,000/],
  ['in Hindi', 'बैंक में कितने पैसे हैं?', 'बैंक में ₹8,460 हैं।', /8,460/],
  ['in Hindi with English letters', 'bank mein kitne paise hain?', 'Bank mein ₹8,460 hain.', /8,460/],
  ['in Marathi', 'बँकेत किती पैसे आहेत?', 'बँकेत ₹8,460 आहेत.', /8,460/],
];
test('a wrong figure, meaning, period or account never gets out, when the second try is as wrong, fails or never comes', async () => {
  for (const [what, heard, say, lie] of LIES) for (const [then, second] of [['the same again', says(say, ['c1'])], ['a lost connection', new Error('lost')], ['nothing in it', says('')], ['no answer and no call', { calls: [] } as unknown as Reply]] as const) {
    const p = phone();
    server.asked = []; server.replies = [says(say, ['c1']), second];
    const turn = await ask(heard, p);
    assert.doesNotMatch(turn.say.replace(/\n/g, ' '), lie, `${what}, then ${then}: ${turn.say}`);
    safeFor(turn, p, heard, `${what}, then ${then}`);
    assert.equal(server.asked.length, 3, `${what} is asked twice more, at the same moment`);
    assert.match(server.asked[1].steps.at(-1)!.results[0].text, /^You answered/);
  }
});
test('the right correction is given, and a second try that is right is used', async () => {
  server.replies = [says('You have ₹8,460 in the bank.'), says('You have **₹32,730** in the bank.')];
  const turn = await ask('how much is in my bank?', phone());
  assert.deepEqual([turn.by, turn.say], ['ai', 'You have **₹32,730** in the bank.']);
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /This can't stand: "You have ₹8,460 in the bank\." What is so: ₹32,730 is in your .* account\. Answer their question: "how much is in my bank\?"/);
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
test('a reply that never comes ends in time, with the phone’s own figure, and a repair is given the time it needs', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  const never = () => new Promise<Reply>(() => {});
  const late = (ms: number, r: Reply) => () => new Promise<Reply>((go) => setTimeout(() => go(r), ms));
  const p = phone();
  server.replies = [never];
  const none = await ahead(t, ask('how much is in my bank?', p), 30_000);
  assert.match(none.made.say, /₹32,730/);
  assert.ok(none.took <= 15_000, `${none.took}`);
  // The first reply took nearly all of it, and the repair still gets its own time.
  server.replies = [late(13_000, says('You have ₹8,460 in the bank.')), late(6000, says('You have ₹32,730 in the bank.'))];
  const slow = await ahead(t, ask('how much is in my bank?', phone()), 30_000);
  assert.deepEqual([slow.made.by, slow.made.say], ['ai', 'You have ₹32,730 in the bank.']);
  server.replies = [late(13_500, says('You have ₹8,460 in the bank.')), never];
  const longest = await ahead(t, ask('how much is in my bank?', phone()), 30_000);
  assert.doesNotMatch(longest.made.say, /8,460/);
  assert.ok(longest.took <= 23_000, `the longest wait was ${longest.took / 1000} s`);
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
test('a question to tap has no wrong amount in it', async () => {
  server.replies = [says('You have ₹32,730 in the bank.', [], { next: ['What can I do with ₹8,460 in my bank?', 'What is due on 5 January?'] })];
  assert.deepEqual((await ask('how much is in my bank?', phone())).next, ['What is due on 5 January?']);
});
test('what he said is looked up again after a payment, a change of limit and midnight, and he says that it changed', async () => {
  const p = phone();
  server.replies = [says('You spent ₹5,160 on food this month, and ₹840 is left.')];
  const heard = 'how much did I spend on food?';
  await ask(heard, p);
  p.l = { ...sample, spends: [...sample.spends, pay('new1', '2026-12-26T17:00:00', 'Demo Kitchen', 340, 'food')] } as World;
  server.asked = []; server.replies = [says('You spent ₹5,160 on food this month.'), says('It is ₹5,500 now. Earlier I said ₹5,160, but a payment came in since.')];
  const turn = await ask(heard, p);
  assert.match(turn.say, /₹5,500/);
  const [first, second] = server.asked;
  assert.match(first.brief.knows.join('\n'), /Earlier you said ₹5,160\. Now ₹5,500 was spent on Food.*Why: a payment.* came in since/);
  assert.match(second.steps.at(-1)!.results[0].text, /₹5,160 was said earlier and no longer holds.*₹5,500/);
  // The phone alone puts it right as well.
  p.talk = newTalk(); p.l = sample; server.replies = [says('You spent ₹5,160 on food this month.')];
  await ask(heard, p);
  p.l = { ...sample, spends: [...sample.spends, pay('new1', '2026-12-26T17:00:00', 'Demo Kitchen', 340, 'food')] } as World;
  server.replies = [];
  assert.match((await ask(heard, p)).say, /5,500[^]*Earlier I said ₹5,160\. That no longer holds: it is ₹5,500 now\./);
  // A new month: what was spent before midnight on the 31st isn't this month's.
  p.talk = newTalk(); p.l = sample; p.now = new Date('2026-12-31T23:58:00');
  server.replies = [says('You spent ₹5,160 on food this month.')];
  await ask(heard, p);
  p.now = new Date('2027-01-01T00:03:00');
  server.replies = [says('You spent ₹5,160 on food this month.'), says('You spent ₹5,160 on food this month.')];
  assert.doesNotMatch((await ask(heard, p)).say, /₹5,160(?!.*(?:Dec|last month))/);
});
test('no reason is made up for a figure that changed', async () => {
  const p = phone();
  server.replies = [says('You have ₹32,730 in the bank.')];
  await ask('how much is in my bank?', p);
  p.l = { ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount: t.amount - 5000 } : t)) } as World;
  server.asked = []; server.replies = [says('You have ₹27,730 in the bank.'), says('You have ₹27,730 in the bank. Earlier I said ₹32,730, and that no longer holds.')];
  const turn = await ask('how much is in my bank?', p);
  assert.match(turn.say, /no longer holds/);
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /Earlier in this chat you said ₹32,730/);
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
test('for four different people, whatever the model claims, the answer holds against their own ledger', async () => {
  const QUESTIONS = ['how much is in my bank?', 'how much do I owe on my card?', 'how much is left in food?', 'how much did I spend this month?', 'how is my goal going?', 'how much can I save?', 'what bills are coming?', 'bank mein kitna hai?', 'इस महीने कितना खर्च हुआ?', 'माझं किती शिल्लक आहे?'];
  const CLAIMS = [(n: string) => `You have ${n} in the bank.`, (n: string) => `Food took ${n} this month and all is fine.`, (n: string) => `Bank mein ${n} hain.`, (n: string) => `खाने के लिए ${n} बचे हैं।`];
  for (const { who, l, now } of people) {
    const amounts = [...new Set(evidence({ l, now, talk: newTalk(), ran: [], given: new Set() }).facts.map((f) => f.amount))].filter((n) => n > 12);
    for (const [i, heard] of QUESTIONS.entries()) for (const [k, claim] of CLAIMS.entries()) {
      const say = claim(`₹${amounts[(i * 7 + k * 3) % amounts.length].toLocaleString('en-IN')}`);
      server.replies = [says(say), says(say)];
      const p = phone({ l, now });
      safeFor(await ask(heard, p), p, heard, `${who}, ${heard}, "${say}"`);
    }
  }
});
test('the switch turns all of it off at once', async () => {
  meaning.on = false;
  try {
    server.replies = [says('You have ₹13,731 in the bank.')];
    assert.equal((await ask('how much is in my bank?', phone())).say, 'You have ₹13,731 in the bank.', 'as it was before: the number is in a result');
  } finally { meaning.on = true; }
});
