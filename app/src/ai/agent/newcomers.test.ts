import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { isLater, LANGS, type Lang } from '../../core/langs.ts';
import { loadWords } from '../../i18n/load.ts';
import { calls, says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, sample } from './people.ts';
import { clausesOf } from './clauses.ts';
import type { Fact } from './meaning.ts';

const { agentFor, newTalk } = await import('./run.ts');
for (const l of LANGS.filter(isLater)) await loadWords(l);

/** What a stranger asks first, and answers a model gave to it: what is true is said as it is, and what is false is sent back, in every language. */

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const WRITTEN: [Lang, RegExp][] = [['bn-IN', /[\u0980-\u09ff]/], ['pa-IN', /[\u0a00-\u0a7f]/], ['gu-IN', /[\u0a80-\u0aff]/], ['od-IN', /[\u0b00-\u0b7f]/], ['ta-IN', /[\u0b80-\u0bff]/], ['te-IN', /[\u0c00-\u0c7f]/], ['kn-IN', /[\u0c80-\u0cff]/], ['ml-IN', /[\u0d00-\u0d7f]/], ['mr-IN', /महिन्|योजना बनवा/], ['hi-IN', /[\u0900-\u097f]/]];
const langOf = (heard: string): Lang => WRITTEN.find(([, at]) => at.test(heard))?.[0] ?? 'en-IN';
const chat = (lang: Lang) => { const talk = newTalk(); return async (heard: string) => (await watch((on, s) => agentFor({ talk, lang, ai: true, ledger: () => sample, now: () => SAMPLE_NOW })(heard, on, s))).turn; };
const notes = () => server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.filter((r) => r.id === 'answer').map((r) => r.text)));
const FOOD = { as: 'total', budget: 'food', period: 'this_month' };
type Row = [heard: string, answers: string[], before?: string, look?: typeof FOOD];
/** Whether the answer was sent back to the model. */
async function sentBack(heard: string, say: string, before?: string, look?: typeof FOOD): Promise<boolean> {
  const ask = chat(langOf(heard));
  if (before) { server.replies = []; await ask(before); }
  server.asked = [];
  server.replies = [...(look ? [calls(['look', look])] : []), says(say), says(say), says(say)];
  await ask(heard);
  assert.ok(server.asked.length, `${heard} went to the model`);
  return notes().length > 0;
}


test('the phone never says a sum under a title the model gave it, unless the title is so', async () => {
  const ask = chat('ml-IN');
  server.replies = [calls(['look', { as: 'total', period: 'this_month' }]), calls(['work_out', { what: 'sum', sum: '14260-5160-2350-4100-1700', title: 'ബഡ്ജറ്റുകളിൽ ബാക്കി', unit: 'rupees' }]), new Error('lost'), new Error('lost')];
  const turn = await ask('ഈ മാസം എന്റെ പണം എവിടെ പോകുന്നു?');
  assert.doesNotMatch(turn.say, /950/);
  assert.match(turn.say, /14,260/);
});
test('what is kept in a year is never taken twelve times', async () => {
  const ask = chat('en-IN');
  server.replies = [says('Stopping the gym keeps the most, ₹14,400 a year, if you no longer use it.')];
  await ask('Which subscriptions should I cancel?');
  server.asked = [];
  server.replies = [calls(['work_out', { what: 'sum', sum: '14400*12', title: 'In a year you would keep', unit: 'rupees' }]), says('Stopping the gym keeps ₹14,400 in a year.')];
  const turn = await ask('How much would that save in a year?');
  assert.doesNotMatch(turn.say, /1,72,800/);
  assert.match(turn.say, /14,400/);
});
test('"I can’t answer" never follows words that stand, and what was looked up is said before them', async () => {
  const say = 'It adds ₹31,000 a year to the Goa goal. Move it on the day your pay comes, before anything else.';
  const ask = chat('en-IN');
  server.replies = [says(say), says(say), says(say)];
  const turn = await ask('What should I do so that I never miss saving for my trip?');
  assert.doesNotMatch(turn.say, /can’t answer|31,000/);
  assert.match(turn.say, /Move it on the day your pay comes/);
});
test('a budget nobody named never gives its figure for an amount that only looks the same', async () => {
  const say = 'Put ₹2,500 of the raise away on payday. Do not start a new loan on it.';
  server.replies = [says(say), says(say), says(say)];
  assert.doesNotMatch((await chat('en-IN')('My pay goes up soon, what is wise?')).say, /limit for Travel/);
  assert.doesNotMatch(notes().join(' '), /limit for Travel/);
});

/** The same right answers in other words people use for them, and what was said wrongly beside them. */
const SO: Row[] = [
  ['kharcha kaise kam karun?', [
    'Hafte mein ek food order kam kijiye, usse mahine ka ₹1,040 bachta hai.',
    'Delivery apps se ek order kam kijiye hafte mein, isse ₹1,040 mahine ke bachenge.',
  ]],
  ['How do I save more?', [
    'Order once less a week, that keeps ₹1,040 a month.',
    'Eat out once less a month, that keeps ₹680.',
  ]],
  ['खर्चा कम करने के 3 तरीके बताओ', [
    'तीन तरीके ये हैं।\n- डिलीवरी ऐप एक कम: लगभग ₹1,040 महीने के बचेंगे।\n- बाहर का खाना एक कम: लगभग ₹680 महीने के बचेंगे।',
  ]],
  ['खर्च कैसे कम करूँ?', [
    'हफ़्ते में एक फ़ूड ऑर्डर कम कीजिए, उससे महीने का ₹1,040 बचता है।',
  ]],
  ['Will that fit in my budget?', [
    'Yes. Food has ₹840 left for the ₹500 meal, and Travel has ₹800 left for the ₹200 getting there.',
  ], 'Plan my weekend under 1000'],
  ['How much should I keep there?', [
    'For money you may need within a year, keep ₹64,800 in the bank or a fixed deposit.',
    'Keep ₹64,800 to ₹1,29,600 there.',
  ], 'Which is better, FD or mutual fund for my emergency money?'],
  ['theek hai, aur agle mahine?', [
    'January mein ₹20,542 bank mein bachenge, plan ke saath. Bina plan ke ₹18,398 bache the, toh plan se ₹2,144 extra bachega.',
  ], 'yaar is mahine kuch zyada hi kharcha ho gaya, kya karun'],
  ['माझे पैसे कुठे जास्त जातात?', [
    'सर्वात जास्त पैसे Swiggy वर गेले, ₹1,831. त्यानंतर DMart ₹1,360, Blinkit ₹1,170 आणि AJIO ₹951 वर गेले.',
  ]],
  ['Where is most of my money going?', [
    'Most of your ₹14,260 went to Food, ₹5,160, and Groceries, ₹4,100.',
  ]],
  ['I got a bonus of 25000, what should I do?', [
    'Put ₹22,500 into your reserve. The other ₹2,500 is for fun.',
  ]],
  ['Can I retire early?', [
    'A year needs roughly ₹2,59,000, so you would want ₹65,00,000 to ₹78,00,000 put away.',
  ]],
  ['What is my net worth?', [
    'About ₹24,270: the ₹32,730 in your bank minus the ₹8,460 on your cards.',
  ]],
  ['Is Swiggy or Zomato cheaper for me?', [
    'Zomato is cheaper: ₹275 an order against ₹327 at Swiggy.',
  ]],
  ['How is my Goa trip going?', [
    'The Goa trip has ₹9,250 saved. ₹6,050 of it is in the virtual wallet and ₹3,200 was paid already.',
  ]],
];
test('a right answer stands in whatever natural words it is said', async () => {
  for (const [heard, answers, before] of SO) for (const say of answers) assert.equal(await sentBack(heard, say, before), false, `${say}\n${notes()[0]}`);
});
test('our own sentence is only put in where a person would say it', () => {
  const none: Fact[] = [{ amount: 259_000, is: 'spent' }, { amount: 259_000, is: 'usual', of: 'year' }, { amount: 259_000, is: 'usual', year: true }, { amount: 275, is: 'usual', of: 'zomato', names: ['Zomato'] }, { amount: 6900, is: 'spent', of: 'top day', names: ['sundays'] }, { amount: 64_800, is: 'usual', of: 'fund', names: ['reserve'] }];
  for (const f of none) for (const voice of ['en-IN', 'hinglish', 'hi-IN', 'mr-IN'] as const) assert.deepEqual(clausesOf(f, voice, SAMPLE_NOW), [], JSON.stringify(f));
});
