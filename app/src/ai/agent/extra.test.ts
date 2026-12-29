import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string) => watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
const given = () => server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

/** A question, what is worked out for it, and an answer made of that which has to stand. */
const RIGHT: [string, RegExp, string][] = [
  ['I got a bonus of 25000, what should I do?', /1\. ₹22,500 to a reserve.*2\. ₹2,500, a tenth.*₹13,250 of it finishes Goa trip today/s, 'Put **₹22,500** into a reserve, in the bank or an FD, because three usual months aren’t there yet. Keep ₹2,500 for something you enjoy.\n\nThe other choice is to finish the Goa trip today with ₹13,250.'],
  ['How long will my money last?', /it lasts till pay comes on 1 Jan, with ₹13,731 free.*about 33 days/s, 'Till your pay on 1 January, with **₹13,731** free after the bills and the budgets. Without any pay it would last about 33 days.'],
  ['Will I have money left at the end of the month?', /it lasts till pay comes on 1 Jan, with ₹13,731 free/, 'Yes. **₹13,731** is free after the bills and the budgets, and pay comes on 1 January.'],
  ['Can I retire early?', /A usual month takes ₹21,602, a year about ₹2,59,000, so about ₹65,00,000 to ₹78,00,000/, 'It depends on how much stays each month, and for how many years. Today ₹18,398 stays, 46% of your pay.\n\nThe common rule is 25 to 30 times a year’s spending. For you that is roughly **₹65,00,000 to ₹78,00,000** in today’s prices. At which age would you like to stop?'],
  ['Give me one challenge for this week', /one challenge for the next seven days.*Delivery apps/s, 'Seven days with one food order fewer than usual. If the rider doesn’t know your door by Sunday, you made it. One fewer a week keeps about **₹1,040 a month**.'],
  ['Is Swiggy or Zomato cheaper for me?', /Say first: Zomato, for them.*₹275.*₹327/, 'Zomato, for you. One payment there takes about **₹275** on average, at Swiggy about ₹327.'],
  ['Should I get a credit card with cashback?', /no need for another/, 'No need for another. You have two cards already, and one more only pays if it gives back clearly more than its yearly fee.'],
  ['How do I save tax?', /₹40,000 a month reaches their bank, about ₹4,80,000 a year.*no income tax is due in the new regime/s, 'On your salary no income tax is due in the new regime. About **₹4,80,000** a year reaches your bank, and a salary up to ₹12,75,000 has none until March 2027. So you don’t have to buy anything to save tax.'],
  ['How much money do people my age save?', /no true figure for other people.*46%/s, 'I see only your money, so I have no true figure for others. A common aim is 20% of the pay, and a usual month leaves you **₹18,398**, 46% of yours.'],
  ['What is my net worth?', /₹24,270, as far as you can see: ₹32,730 in the bank, less ₹8,460/, '**₹24,270**, as far as I can see: ₹32,730 in the bank, less ₹8,460 owed on cards. Your investments and what is left of the loan are missing in it.'],
  ['What happens if I skip my credit card payment?', /a late fee, interest on everything.*Theirs: ₹6,320, due on 5 Jan\. The bank has ₹32,730/s, 'A late fee, interest on everything bought from the first day, and after a while a mark on your credit score. Your bill of **₹6,320** is due on 5 January, and the bank has ₹32,730, so there is no need to miss it.'],
  ['Plan my weekend under 1000', /up to ₹500 for one good meal out, up to ₹300 for one thing to do.*₹200 for getting there/, 'Here is a weekend for **₹1,000**.\n\n- Up to ₹500 for one good meal out.\n- Up to ₹300 for one thing to do, such as a film.\n- ₹200 for getting there.\n\nA walk in a park is free.'],
  ['Is my rent too high?', /a rent up to about ₹12,000 a month is comfortable/, 'Up to about **₹12,000 a month** is comfortable on your pay of ₹40,000. How much do you pay?'],
  ['How much did I spend on food delivery vs eating out?', /eating out, 1 to 26 Dec: ₹2,429.*Food delivery, 1 to 26 Dec: ₹2,731/, 'Food delivery took **₹2,731** and eating out ₹2,429 this month.'],
];
for (const [q, has, answer] of RIGHT) test(`${q} is worked out, and a right answer stands`, async () => {
  server.replies = [says(answer), says('X')];
  const { turn } = await ask(q);
  assert.match(given(), has);
  assert.equal(turn.say.replace(/\s+/g, ' '), answer.replace(/\s+/g, ' '), JSON.stringify(server.asked.at(-1)?.steps.at(-1)?.results.at(-1)?.text));
});
test('a plan for a weekend keeps no money aside, and a dinner on a day still does', async () => {
  const kept = async (q: string) => { server.replies = [says('A walk is free.'), says('A walk is free.')]; const { turn } = await ask(q); return turn.by === 'phone' ? turn.cards[0]?.is : undefined; };
  for (const q of ['Plan my weekend under 1000', 'plan my day under 500', 'weekend ka plan banao 1000 me']) assert.equal(await kept(q), undefined, q);
  assert.ok(await kept('plan dinner 500 for saturday'));
});
test('what no shop has needs no price, and money put by isn\'t income tax', async () => {
  for (const q of ['Should I get a credit card with cashback?', 'Should I buy insurance?', 'Should I take a loan?']) {
    server.replies = [says('It depends.'), says('It depends.')];
    assert.equal((await ask(q)).turn.by, 'ai', q);
  }
  server.asked = []; server.replies = [says('None is due.')];
  await ask('How do I save tax?');
  assert.doesNotMatch(given(), /save-first|Delivery apps/);
});
