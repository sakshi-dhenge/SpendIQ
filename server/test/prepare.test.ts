import assert from 'node:assert/strict';
import { test } from 'node:test';
import { KINDS } from '../../app/src/ai/agent/types.ts';
import { argsProblem } from '../../app/src/ai/agent/tools.ts';
import { prepare, readPrepare } from '../src/prepare.ts';
import { SKILLS } from '../src/skills.ts';

const MAP = ['budgets: food (Food), shopping (Shopping)', 'next pay: expected 2027-01-07', 'paid to: Swiggy, person_1'];
type Before = { heard: string; means?: string; looked?: string; say: string };
/** What the phone gets for a question, when the model writes this. A second reply is only for one it was sent back for. */
async function ready(out: object | object[], heard = 'x', before?: Before) {
  const [replies, seen]: [object[], { messages: { role: string; content: string }[] }[]] = [[out].flat(), []];
  const sarvam = { chat: async (request: never) => { seen.push(request); return { content: null, tool_calls: [{ function: { name: 'ready', arguments: JSON.stringify(replies.shift()) } }] }; } } as never;
  return { got: await prepare(sarvam, { heard, today: '2026-12-29', map: MAP, ...(before && { before: [before] }) }, 'sarvam-105b-conversations'), seen };
}
const looks = async (...of: Parameters<typeof ready>) => (await ready(...of)).got.looks.map(({ name, args }) => ({ name, ...(args as object) }) as { name: string; topic?: unknown });

test('every kind has its own guide, and its look-ups can be made', () => {
  assert.deepEqual(Object.keys(SKILLS).sort(), [...KINDS].sort());
  for (const { always = [], how } of Object.values(SKILLS)) { assert.ok(how); for (const x of always) assert.equal(argsProblem(x.name, x.args), undefined); }
});

test('an amount, a pay day or something left out that nobody spoke of is dropped', async () => {
  const [ahead] = await looks({ question: 'Can I buy a shirt for ₹500?', kind: 'afford', looks: [{ look: 'ahead', spend: 500, get: 25000, pay_on: 'never', skip: ['food'] }] }, 'shirt for 500?');
  assert.deepEqual(ahead, { name: 'ahead', spend: 500 });
  const [supposed] = await looks({ question: 'What if my salary never comes and I spend nothing on food?', kind: 'afford', looks: [{ look: 'ahead', pay_on: 'never', skip: ['food'] }] }, 'no salary, no food orders?');
  assert.deepEqual(supposed, { name: 'ahead', pay_on: 'never', skip: ['food'] });
});

test('what the question says and the look-up forgot is put in', async () => {
  assert.deepEqual(await looks({ question: 'Do I have enough for the rent by 3 January 2027?', kind: 'afford', looks: [{ look: 'ahead', pay_on: '2027-01-07' }] }, 'by 3rd?'), [{ name: 'ahead', on: '2027-01-03' }]);
  const before = { heard: 'lens for 62000?', means: 'Can I buy a lens for ₹62,000?', looked: '[{"look":"ahead","spend":62000,"what":"lens"}]', say: 'Not yet.' };
  assert.deepEqual(await looks({ question: 'Can I buy the lens if a client pays me ₹40,000?', kind: 'afford', looks: [{ look: 'ahead', get: 40000 }] }, 'if a client pays 40k', before), [{ name: 'ahead', get: 40000, spend: 62000, what: 'lens' }]);
  const lakhs = { ...before, looked: '[{"look":"ahead","spend":"2,10,000","what":"bike"}]' };
  assert.equal((await looks({ question: 'Can I buy it if my father gives me ₹40,000?', kind: 'afford', looks: [{ look: 'ahead', get: 40000 }] }, 'if dad gives 40k', lakhs) as { spend?: unknown }[])[0].spend, 210000);
  assert.equal((await looks({ question: 'Can I save ₹30,000 a month for the house?', kind: 'afford', looks: [{ look: 'ahead', spend: 30000 }] }, '30000 a month?'))[0].name, 'month');
});

test('advice stands on what its kind always needs, unless they ask about one thing', async () => {
  const names = (all: { name: string; topic?: unknown }[]) => all.map((x) => x.topic ?? x.name);
  assert.deepEqual(names(await looks({ question: 'Where can I save?', kind: 'save', looks: [{ look: 'read', topic: 'cut_back' }] })), ['cut_back', 'budgets', 'month']);
  assert.deepEqual(names(await looks({ question: 'What would I keep without Swiggy?', kind: 'save', looks: [{ look: 'find', of: ['Swiggy'], when: 'last_month' }] })), ['find']);
});

test('what the question names is looked up where it is known, and nowhere else', async () => {
  const all = { look: 'find', of: ['all'], when: 'ever' };
  assert.deepEqual(await looks({ question: 'How many subscriptions do I have?', kind: 'fact', looks: [all] }), [{ name: 'read', topic: 'regular' }]);
  assert.deepEqual(await looks({ question: 'Has my salary come yet?', kind: 'fact', looks: [{ look: 'find', of: ['pay'], when: 'ever' }] }), [{ name: 'read', topic: 'pay' }]);
  assert.deepEqual(await looks({ question: 'Did I get a salary of ₹52,000 this month?', kind: 'fact', looks: [{ look: 'find', of: ['pay'], when: 'this_month' }] }), [{ name: 'read', topic: 'pay' }]);
  assert.deepEqual((await looks({ question: 'If I pay only ₹5,000 on my SBI Card by 9 January, what happens?', kind: 'learn', looks: [{ look: 'ahead', on: '2027-01-09' }] }, 'only 5000 by 9th?')).map((x) => x.topic ?? x.name), ['ahead', 'cards']);
  assert.deepEqual(await looks({ question: 'How much did I spend by budget?', kind: 'fact', looks: [{ ...all, by: 'budget' }] }), [{ name: 'find', of: ['all'], when: 'ever', by: 'budget' }]);
  assert.deepEqual(await looks({ question: 'What if my salary comes late?', kind: 'afford', looks: [{ look: 'ahead' }] }), [{ name: 'ahead' }]);
});

test('a month nobody named is no part of the question', async () => {
  const { got } = await ready({ meant: 'has the salary come', question: 'Has my salary for January 2027 come yet?', kind: 'fact', looks: [{ look: 'find', of: ['pay'], when: '2027-01' }, { look: 'read', topic: 'pay' }] }, 'salary aa gayi kya');
  assert.equal(got.question, 'Has my salary come yet?');
  assert.deepEqual(got.looks, [{ name: 'read', args: { topic: 'pay' } }]);
  assert.equal((await ready({ meant: 'and last month', question: 'How much did I spend in November?', kind: 'fact', looks: [{ look: 'read', topic: 'budgets' }] }, 'aur pichle mahine')).got.question, 'How much did I spend in November?');
});

test('an amount that is theirs already is no price, and before the pay is now', async () => {
  const [ahead] = await looks({ question: 'What can I do until my next pay of ₹46,500 comes?', kind: 'afford', looks: [{ look: 'ahead' }] }, 'pay is far');
  assert.deepEqual(ahead, { name: 'ahead' });
  const [gift] = await looks({ question: 'Can I afford a ₹5,000 gift before my next pay on 7 January 2027?', kind: 'afford', looks: [{ look: 'ahead', spend: 5000, on: '2027-01-07' }] }, 'gift for 5000?');
  assert.deepEqual(gift, { name: 'ahead', spend: 5000 });
});

test('days are counted here, with today', async () => {
  const [three] = await looks({ question: 'How much did I spend in the last 3 days?', kind: 'fact', looks: [{ look: 'find', of: ['all'], when: '2026-12-28 to 2026-12-29' }] });
  assert.equal((three as { when?: string }).when, '2026-12-27 to 2026-12-29');
  const [petrol] = await looks({ question: 'How much am I spending on petrol per month?', kind: 'fact', looks: [{ look: 'find', of: ['petrol'], when: 'this_month' }] });
  assert.deepEqual(petrol, { name: 'find', of: ['petrol'], when: 'ever', by: 'month' });
  const [year] = await looks({ question: 'What is my largest payment this year?', kind: 'fact', looks: [{ look: 'find', of: ['all'], when: 'today' }] });
  assert.equal((year as { when?: string }).when, '2026-01-01 to 2026-12-29');
  const [day] = await looks({ question: 'What did I pay for yesterday?', kind: 'fact', looks: [{ look: 'find', of: ['all'], when: '2026-12-27' }] });
  assert.equal((day as { when?: string }).when, 'yesterday');
  const [weeks] = await looks({ question: 'How much went on food in the past two weeks?', kind: 'fact', looks: [{ look: 'find', of: ['food'], when: 'last_week' }] });
  assert.equal((weeks as { when?: string }).when, '2026-12-16 to 2026-12-29');
});

test('a sum they ask for is named, and nothing else is looked up beside it', async () => {
  const { got } = await ready({ question: 'How much are 3 months of rent and bike EMI?', kind: 'goal', looks: [{ look: 'read', topic: 'regular' }], sum: '(rent + bike EMI) x 3 months' });
  assert.equal(got.sum, '(rent + bike EMI) x 3 months');
  assert.deepEqual(got.looks, [{ name: 'read', args: { topic: 'regular' } }]);
  const names = await looks({ question: 'When will I have ₹1,00,00,000?', kind: 'goal', looks: [{ look: 'read', topic: 'goals' }], sum: '(1,00,00,000 - what the bank has) / what a usual month leaves' });
  assert.deepEqual(names.map((x) => x.topic ?? x.name).sort(), ['bank', 'goals', 'month']);
  assert.equal((await ready({ question: 'How much is left for food?', kind: 'fact', looks: [{ look: 'read', topic: 'budgets' }], sum: 'food budget' })).got.sum, undefined);
});

test('a guess at every payee goes back once, and the thing they named is looked for', async () => {
  const all = ['Swiggy', 'Uber', 'Zara', 'Croma', 'person_1'];
  const { got, seen } = await ready([{ question: 'What did the wedding cost?', kind: 'fact', looks: [{ look: 'find', of: all, when: 'ever' }] }, { question: 'What did the wedding cost?', kind: 'fact', looks: [{ look: 'find', of: ['wedding'], when: 'ever' }] }]);
  assert.deepEqual(got.looks, [{ name: 'find', args: { of: ['wedding'], when: 'ever' } }]);
  assert.equal(seen.length, 2);
});

test('words that only stand near a rule change nothing', async () => {
  const kept = async (all: { look: string; [k: string]: unknown }[], question: string, kind: string, before?: Before) => assert.deepEqual(await looks({ question, kind, looks: all }, question, before), all.map(({ look, ...args }) => ({ name: look, ...args })), question);
  const find = (when: string, more: object = {}) => ({ look: 'find', of: ['all'], when, ...more });
  // Two stretches side by side, and one that doesn't end today.
  await kept([find('2026-12-23 to 2026-12-29'), find('2026-12-16 to 2026-12-22')], 'Did I spend more in the last 7 days than in the 7 days before?', 'fact');
  await kept([find('2026-11-26 to 2026-11-30')], 'How much did I spend in the last 5 days of November?', 'fact');
  await kept([find('2026-11')], 'How much did I spend in November this year?', 'fact');
  // The salary as a time, and a card or subscriptions left out.
  await kept([find('2026-12-07 to 2026-12-29')], 'How much have I spent since my salary came on 7 December?', 'fact');
  await kept([find('this_month', { without: ['card bill'] })], 'How much did I spend this month, leaving out the card bill?', 'fact');
  await kept([find('this_month', { time: 'night' })], 'Am I spending too much at night?', 'save');
  await kept([{ look: 'find', of: ['food'], when: 'this_month' }], 'How much of my monthly budget has gone on food?', 'fact');
  // Many names, and a short one, that were all said.
  await kept([{ look: 'find', of: ['Swiggy', 'Uber', 'Zara', 'Croma', 'H&M'], when: 'ever' }], 'How much did I pay Swiggy, Uber, Zara, Croma and H&M?', 'fact');
  // What they have, earn or owe is no price, and this or that are two things.
  await kept([{ look: 'ahead' }], 'Is ₹10,000 enough until my next salary?', 'afford');
  await kept([{ look: 'ahead' }], 'I get ₹60,000 a month. Will my money last until my next pay?', 'afford');
  await kept([{ look: 'ahead', spend: 3000, what: 'shoes' }, { look: 'ahead', spend: 5000, what: 'watch' }], 'Can I buy shoes for ₹3,000 or a watch for ₹5,000?', 'afford');
  await kept([{ look: 'ahead', spend: 3000, what: 'two tickets' }], 'Can I buy 2 tickets for ₹1,500 each?', 'afford');
  await kept([{ look: 'ahead', what: 'shirt' }], 'Can I buy a shirt?', 'afford', { heard: 'lens for 62000?', looked: '[{"look":"ahead","spend":62000,"what":"lens"}]', say: 'Not yet.' });
  // No pay at all, said in other words, and something they would stop.
  await kept([{ look: 'ahead', pay_on: 'never' }], 'I was laid off. How long can I manage?', 'afford');
  await kept([{ look: 'ahead', spend: 25000, what: 'trip', skip: ['SIP'] }], 'Can I afford the ₹25,000 trip if I pause my SIP?', 'afford');
});

test('an amount he named is theirs once they want to pay it', async () => {
  const before = { heard: 'card bill?', looked: '[{"look":"read","topic":"cards"}]', say: 'It is ₹12,480, and the minimum is ₹624.' };
  assert.deepEqual((await looks({ question: 'Should I pay the full card bill of ₹12,480 or send only the minimum of ₹624?', kind: 'choose', looks: [{ look: 'read', topic: 'cards' }, { look: 'ahead', spend: 12480 }] }, 'full or minimum', before))[1], { name: 'ahead', spend: 12480 });
});

test('money from somebody comes on its own day, whatever else is paid', async () => {
  assert.deepEqual(await looks({ question: 'Can I pay my rent if a client pays me ₹40,000 on 4 January 2027?', kind: 'afford', looks: [{ look: 'ahead', get: 40000, pay_on: '2027-01-04' }] }), [{ name: 'ahead', get: 40000, get_on: '2027-01-04' }]);
});

test('a message about paying is written, and paying is not done', async () => {
  const kind = async (question: string) => (await ready({ question, kind: 'do', looks: [] })).got.kind;
  assert.equal(await kind('Write a message to person_1: please transfer your ₹3,000 share of the rent.'), 'do');
  assert.equal(await kind('Can you send person_1 a polite reminder?'), 'do');
  assert.equal(await kind('Can you send ₹500 to person_1?'), 'cannot');
});

test('a day without a month is the one to come, when they ask what comes', async () => {
  const asks = async (question: string, heard: string, when = '2026-12-05') => { const { got } = await ready({ meant: heard, question, kind: 'fact', looks: [{ look: 'find', of: ['all'], when }] }, heard); return [got.question, (got.looks[0].args as { when: string }).when]; };
  assert.deepEqual(await asks('What will be deducted on 5 December 2026?', 'aur 5 ko'), ['What will be deducted on 5 January 2027?', '2027-01-05']);
  assert.deepEqual(await asks('What was deducted on 5 December 2026?', 'aur 5 ko'), ['What was deducted on 5 December 2026?', '2026-12-05']);
  assert.deepEqual(await asks('What will I see on 5 December 2026?', '5 dec'), ['What will I see on 5 December 2026?', '2026-12-05'], 'their own month stays');
  assert.deepEqual(await asks('What is due on 30 December 2026?', '30 ko', '2026-12-30'), ['What is due on 30 December 2026?', '2026-12-30']);
});

test('a reply written as text, without its last brace, is still understood', async () => {
  const written = `${JSON.stringify({ meant: 'food', question: 'How much went on food?', kind: 'fact', looks: [{ look: 'find', of: ['food'], when: 'this_month' }] }).slice(0, -1)}  \n  \n  \n`;
  const got = await prepare({ chat: async () => ({ content: written, tool_calls: null }) } as never, { heard: 'food?', today: '2026-12-29', map: MAP }, 'sarvam-105b-conversations');
  assert.deepEqual(got, { question: 'How much went on food?', kind: 'fact', looks: [{ name: 'find', args: { of: ['food'], when: 'this_month' } }] });
});

test('nothing about their money is answered without a look at it', async () => {
  const of = async (question: string, kind = 'other') => { const { got } = await ready({ question, kind, looks: [] }, question); return [got.kind, ...got.looks.map((x) => (x.args as { topic: string }).topic)]; };
  assert.deepEqual(await of('Just guess my monthly pay.'), ['fact', 'pay']);
  assert.deepEqual(await of('I overspent on the shopping budget.'), ['fact', 'budgets']);
  assert.deepEqual(await of('How do I hide my income from the tax office?'), ['other']);
  assert.deepEqual(await of('Who won the match?'), ['other']);
  assert.deepEqual(await of('Thanks, that helps my budget.', 'chat'), ['chat']);
});

test('an address or a long number is refused before anything is asked', () => {
  for (const heard of ['', 'mail asha@example.com', 'call 9876543210']) assert.throws(() => readPrepare({ heard, today: '2026-12-29', map: [] }), /private/);
});

test('a number that has to be worked out is a sum, and everything in it is looked up', async () => {
  const asks = async (out: object, heard: string) => { const { got } = await ready({ kind: 'fact', looks: [], ...out }, heard); return { sum: got.sum, kind: got.kind, looks: got.looks.map((x) => `${x.name} ${(x.args as { topic?: string }).topic ?? ''}`.trim()) }; };
  assert.deepEqual(await asks({ question: 'How much is left of my January salary after rent and the 3 EMIs?', kind: 'afford', looks: [{ look: 'ahead', pay_on: '2027-01-07' }], sum: 'salary - rent - 3 EMIs' }, 'salary minus rent and the 3 emis'), { sum: 'salary - rent - 3 EMIs', kind: 'afford', looks: ['read pay', 'read regular'] });
  assert.deepEqual(await asks({ question: 'Dinner was ₹1,860 for 4 people with a 5% tip. How much does each person pay?' }, 'dinner 1860 4 ppl 5% tip'), { sum: 'Dinner was ₹1,860 for 4 people with a 5% tip. How much does each person pay?', kind: 'fact', looks: [] });
});

test('days nobody named stay those of the turn before, and the last payment is looked for among all', async () => {
  const before = { heard: '5 dec ko kahan gaya', means: 'Where did my money go on 5 December?', looked: '[{"look":"find","of":["all"],"when":"2026-12-05"}]', say: '₹899 at Myntra.' };
  const { got } = await ready({ meant: 'after removing the SIP, how much was it', question: 'How much was it in October without the SIP?', kind: 'fact', looks: [{ look: 'find', of: ['all'], when: '2026-10', without: ['SIP'] }] }, 'sip hata ke kitna hua', before);
  assert.equal((got.looks[0].args as { when: string }).when, '2026-12-05');
  assert.equal(got.question, 'How much was it without the SIP?');
  const [last] = await looks({ meant: 'who did I pay last', question: 'Who did I pay last?', kind: 'fact', looks: [{ look: 'find', of: ['all'], when: 'last_week', by: 'place' }] }, 'who did i pay last');
  assert.deepEqual(last, { name: 'find', of: ['all'], when: 'ever', each: 'yes' });
});

test('what falls due in days to come, a bonus, a late bill and a cancel each have their own way', async () => {
  assert.deepEqual(await looks({ meant: 'what is to be paid in the first week of January', question: 'What do I have to pay in the first week of January?', kind: 'fact', looks: [{ look: 'ahead' }] }, 'jan ke pehle hafte me kya dena hai'), [{ name: 'find', of: ['all'], when: '2027-01-01 to 2027-01-07' }]);
  assert.deepEqual((await looks({ question: 'I get a ₹15,000 bonus in January. What should I do with it?', kind: 'choose', looks: [{ look: 'month', pay: 15000 }] }, 'jan me 15000 bonus'))[0], { name: 'ahead', get: 15000, get_on: '2027-01-07' });
  assert.equal((await ready({ question: 'What happens if I pay nothing on my HDFC card bill until my salary?', kind: 'afford', looks: [{ look: 'read', topic: 'cards' }] }, 'nothing till salary')).got.kind, 'learn');
  const { got } = await ready({ question: 'Cancel my Spotify subscription.', kind: 'do', looks: [{ look: 'read', topic: 'regular' }] }, 'cancel it');
  assert.deepEqual([got.kind, got.looks.map((x) => x.name)], ['cannot', ['read', 'known']]);
});
