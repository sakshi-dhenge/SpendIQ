import assert from 'node:assert/strict';
import { test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, people, sample as l } from './people.ts';
import type { World } from './context.ts';
import type { Is } from './reader.ts';
import type { ToolName } from './types.ts';

const { newTalk } = await import('./context.ts');
const { TOOL } = await import('./tools/index.ts');
const { evidence, stampOf } = await import('./evidence.ts');
const { judge, broken } = await import('./proof.ts');
const { clausesOf, filled, handlesOf } = await import('./clauses.ts');
const { tools } = await import('./tools.ts');
const { rupees } = await import('../../core/format.ts');

const now = SAMPLE_NOW;
const proofFor = (of: World = l, at = now) => evidence({ l: of, now: at, talk: newTalk(), ran: [], given: new Set() });

/** What the model may write there, from the tool's own description, so that a new choice is tried too. */
const choices = (tool: string, field: string): string[] => JSON.parse(JSON.stringify(tools)).find((t: { function: { name: string } }) => t.function.name === tool).function.parameters.properties[field].enum;
/** One of each thing a tool can be asked. A tool that isn't here fails the test, so a new one has to be tried. */
const ASKED: Record<Exclude<ToolName, 'web' | 'shops' | 'known'>, { args: object; heard?: string }[]> = {
  status: choices('status', 'of').flatMap((of) => ['how much', 'How can I save 10000 a month?', 'can I put 2000 more'].map((heard) => ({ args: { of, budget: 'food', place: 'Swiggy' }, heard }))),
  look: choices('look', 'as').flatMap((as) => [{}, { budget: 'food' }, { names: ['Swiggy'] }, { show: 'average' }, { by: 'day' }, { by: 'weekday' }].map((x) => ({ args: { as, period: 'this_month', ...x } }))),
  work_out: [{ args: { what: 'what_if', names: ['Swiggy'], keep: 'half' } }, { args: { what: 'what_if', budget: 'food', keep: 'none' } }, { args: { what: 'what_if', amount: 3000 } }],
  do: [{ args: { what: 'plan', amount: 900, item: 'shoes', budget: 'shopping' } }],
};
for (const { who, l, now } of people) test(`every amount a tool gives the model has a meaning: ${who}`, async () => {
  const words = new Set(['web', 'shops', 'known']);
  assert.deepEqual(Object.keys(TOOL).filter((x) => !words.has(x)).sort(), Object.keys(ASKED).sort(), 'a new tool is tried here, or its words come from a page');
  const bare: string[] = [];
  let tried = 0;
  for (const [name, all] of Object.entries(ASKED)) for (const { args, heard = '' } of all) {
    const talk = newTalk();
    const given = new Set([10_000, 2000]);
    const made = await TOOL[name as ToolName].run(args as never, { id: 'c1', l, now, lang: 'en-IN', heard, earlier: '', talk, signal: new AbortController().signal, known: given, given, done: new Set() });
    if (made.failed) continue;
    tried++;
    assert.ok(!broken(made.text), `${JSON.stringify(args)}: ${made.text}`);
    const e = evidence({ l, now, talk, given, ran: [{ call: { id: 'c1', name: name as ToolName, args }, made, said: { id: 'c1', text: made.text }, stamp: stampOf(l, now) }] });
    bare.push(...e.bare.map((b) => `${name} ${JSON.stringify(args)}: nobody said what ${b.said.text} is. Give it a meaning in Made.facts.`));
  }
  assert.deepEqual([...new Set(bare)], []);
  assert.ok(tried > 60, `${tried} results`);
});
/** What the phone looks up by itself, for questions of every kind. A new one is added here with the first question it is for. */
const LOOKED_UP = ['how much is in my bank?', 'How much did I charge to my SBI card after the last statement?', 'How much did I spend on my SBI card this month?', 'How much of it was on my credit card?', 'How much would be left in my bank after I pay the card?', 'How much is going out every month for music and cloud storage?', 'how much do I spend each day on average', 'average spend per day last month', 'cousin ki shaadi mein kitna gift dena chahiye?', 'भाई की शादी में कितना शगुन दूँ?', 'लग्नात किती आहेर द्यावा?', 'emergency fund kitna hona chahiye mere liye', 'where can i cut 2000', 'can i afford a trip to goa 15000 next month', 'make a plan to get out of my loans', 'my friend wants to borrow 20000, should I give it?', 'If I cut my shopping budget to 2500 how much will I have left', 'can i take one more emi of 3k', 'can i get shoes for 3500 today', 'how long till I reach goa if I save 10000 a month', 'What if I drop just the music plan', 'i want to spend less on uber', 'How many purchases did I skip?', 'what bills are coming?', 'which card should I use at Swiggy?', 'agle mahine ka plan bana do', 'how can I save?', 'Which days did I order food this month?', 'how much went on small payments under 200?', 'can i afford a 60000 iphone on emi', 'When will my goal be reached?', 'What was my biggest expense?', 'compare this month with last month', 'what if I cook at home on weekdays and order only on weekends?'];
for (const { who, l, now } of people) test(`every amount the phone looks up by itself has a meaning: ${who}`, async () => {
  const { agentFor } = await import('./run.ts');
  const warned: string[] = [];
  const { warn } = console;
  try {
    for (const heard of LOOKED_UP) {
      console.warn = (x: unknown) => void (String(x).startsWith('No meaning') && warned.push(`${heard}: ${x}`));
      server.replies = [says('Fine.'), says('Fine.')];
      await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => now })(heard, on, s));
    }
  } finally { console.warn = warn; }
  assert.deepEqual([...new Set(warned)], []);
});
test('an amount that a tool gives without a meaning is found out', () => {
  const made = { text: 'The zigzag of it: ₹4,321.' };
  const e = evidence({ l, now, talk: newTalk(), given: new Set(), ran: [{ call: { id: 'c1', name: 'status', args: {} }, made, said: { id: 'c1', text: made.text }, stamp: stampOf(l, now) }] });
  assert.deepEqual(e.bare.map((b) => b.said.value), [4321]);
  assert.equal(judge('That comes to ₹4,321.', e).bad.length, 1, 'and it is not said');
});

/** What is so in the sample month, with the way a person would say it in English, in Hindi typed in English letters, and in Hindi. */
const ROLES: Record<string, [amount: number, en: (n: string) => string, roman: (n: string) => string, hi: (n: string) => string]> = {
  inBank: [32730, (n) => `You have ${n} in the bank.`, (n) => `Aapke bank mein ${n} hain.`, (n) => `आपके बैंक में ${n} हैं।`],
  cardOwed: [8460, (n) => `You owe ${n} on your cards.`, (n) => `Cards par ${n} dena baaki hai.`, (n) => `कार्ड पर ${n} देना बाकी है।`],
  cardBill: [6320, (n) => `Your SBI Card bill is ${n}, due on 5 January.`, (n) => `SBI Card ka bill ${n} hai, 5 January tak.`, (n) => `SBI Card का बिल ${n} है, 5 जनवरी तक।`],
  minimum: [320, (n) => `The minimum due on the card is ${n}.`, (n) => `Card ka minimum due ${n} hai.`, (n) => `कार्ड का मिनिमम ड्यू ${n} है।`],
  free: [13731, (n) => `${n} is free to save now.`, (n) => `${n} abhi bachane ke liye free hain.`, (n) => `${n} अभी बचाने के लिए फ़्री हैं।`],
  goalSaved: [6050, (n) => `You have put aside ${n} for Goa.`, (n) => `Goa ke liye ${n} jama hain.`, (n) => `गोवा के लिए ${n} जमा हैं।`],
  pay: [40000, (n) => `Your monthly pay is ${n}.`, (n) => `Aapki salary ${n} hai.`, (n) => `आपकी सैलरी ${n} है।`],
  usual: [21602, (n) => `A usual month takes ${n}.`, (n) => `Aam mahine mein ${n} jaate hain.`, (n) => `आम महीने में ${n} जाते हैं।`],
  stays: [18398, (n) => `${n} of January's pay stays over.`, (n) => `January ki salary se ${n} bachenge.`, (n) => `जनवरी की सैलरी से ${n} बचेंगे।`],
  foodSpent: [5160, (n) => `Food took ${n} this month.`, (n) => `Food par is mahine ${n} gaye.`, (n) => `खाने पर इस महीने ${n} गए।`],
  foodLeft: [840, (n) => `${n} is left in Food.`, (n) => `Food mein ${n} bache hain.`, (n) => `खाने में ${n} बचे हैं।`],
  allLeft: [4190, (n) => `${n} is left in all the budgets together.`, (n) => `Sab budgets mein milakar ${n} bache hain.`, (n) => `सब बजट में मिलाकर ${n} बचे हैं।`],
  emi: [2400, (n) => `Your EMI is ${n} a month.`, (n) => `Aapki EMI ${n} hai.`, (n) => `आपकी ईएमआई ${n} है।`],
};
/** The bill is owed on the card, so this one is true. */
const ALSO_SO = new Set(['cardOwed cardBill']);
test('any true figure told as another one is caught, and told as itself it passes, in three languages', () => {
  const proof = proofFor();
  for (const lang of [1, 2, 3] as const) {
    const passed: string[] = [];
    let swapped = 0;
    for (const [a, role] of Object.entries(ROLES)) for (const [b, [amount]] of Object.entries(ROLES)) {
      const say = role[lang](rupees(amount));
      const { bad } = judge(say, proof);
      if (a === b) assert.deepEqual(bad, [], say);
      else { swapped++; if (!bad.length && !ALSO_SO.has(`${a} ${b}`)) passed.push(say); }
    }
    assert.equal(swapped, 156);
    assert.deepEqual(passed, []);
  }
});

test('every sentence of ours says what its figure is, and nothing else', () => {
  const wordings = new Set<string>();
  const wrong = new Set<string>();
  for (const { who, l, now } of people) {
    const proof = proofFor(l, now);
    const kinds = new Map<Is, number>();
    for (const f of proof.facts) for (const voice of ['en-IN', 'hinglish', 'hi-IN', 'mr-IN'] as const) for (const say of clausesOf(f, voice, now)) {
      if (!f.amount) continue;
      kinds.set(f.is, 1);
      wordings.add(`${voice} ${say.replace(/[\d,]+/g, '')}`);
      for (const x of judge(say, proof).bad) wrong.add(`${who}, ${voice}: ${say}: ${x.why}`);
    }
    assert.ok(kinds.size >= 8, `${who}: ${[...kinds.keys()].join()}`);
  }
  assert.deepEqual([...wrong], []);
  assert.ok(wordings.size > 200, `${wordings.size} wordings`);
});
test('a handle is filled with a whole sentence, a bank below zero says so by itself, and one that isn’t there is refused', () => {
  const below = { ...l, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-26T09:00:00', amount: -24_500 }] } as unknown as World;
  const [fine, debt] = [handlesOf(proofFor().facts, now), handlesOf(proofFor(below).facts, now)];
  const [key, low] = [fine, debt].map((all) => [...all.keys()].find((k) => k.startsWith('bank.'))!);
  assert.equal(filled(`Good news. {${key}}, and {food.left}.`, fine, 'en-IN', now).say, 'Good news. ₹32,730 is in your IDFC First account, and ₹840 is left in Food.');
  assert.match(filled(`{${low}}.`, debt, 'en-IN', now).say, /^Your Demo Bank account is ₹24,500 below zero\./);
  assert.match(filled(`{${low}}`, debt, 'hinglish', now).say, /₹24,500 minus mein/);
  assert.match(filled(`{${low}}`, debt, 'hi-IN', now).say, /₹24,500 माइनस में/);
  assert.deepEqual(filled('{food.spare} बचे हैं', fine, 'hi-IN', now).missing, ['food.spare']);
});
