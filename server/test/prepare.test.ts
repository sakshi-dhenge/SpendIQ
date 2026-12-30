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

test('an address or a long number is refused before anything is asked', () => {
  for (const heard of ['', 'mail asha@example.com', 'call 9876543210']) assert.throws(() => readPrepare({ heard, today: '2026-12-29', map: [] }), /private/);
});
