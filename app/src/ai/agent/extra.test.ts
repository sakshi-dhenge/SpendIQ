import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string, talk = newTalk()) => watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
const given = () => server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

/** A question, what is worked out for it, and an answer made of that which has to stand. */
const RIGHT: [string, RegExp, string][] = [
  ['I got a bonus of 25000, what should I do?', /1\. ₹22,500 to a reserve.*about one of the three: a good start.*2\. ₹2,500, a tenth.*₹13,250 of it finishes Goa trip today/s, 'Put **₹22,500** into a reserve, in the bank or an FD, because three usual months aren’t there yet. Keep ₹2,500 for something you enjoy.\n\nThe other choice is to finish the Goa trip today with ₹13,250.'],
  ['How long will my money last?', /it lasts till pay comes on 1 Jan, with ₹13,731 free.*about 33 days/s, 'Till your pay on 1 January, with **₹13,731** free after the bills and the budgets. Without any pay it would last about 33 days.'],
  ['Will I have money left at the end of the month?', /it lasts till pay comes on 1 Jan, with ₹13,731 free/, 'Yes. **₹13,731** is free after the bills and the budgets, and pay comes on 1 January.'],
  ['Can I retire early?', /A usual month takes ₹21,602, a year about ₹2,59,000, so about ₹65,00,000 to ₹78,00,000/, 'It depends on how much stays each month, and for how many years. Today ₹18,398 stays, 46% of your pay.\n\nThe common rule is 25 to 30 times a year’s spending. For you that is roughly **₹65,00,000 to ₹78,00,000** in today’s prices. At which age would you like to stop?'],
  ['Give me one challenge for this week', /one challenge for the next seven days.*Delivery apps/s, 'Seven days with one food order fewer than usual. If the rider doesn’t know your door by Sunday, you made it. One fewer a week keeps about **₹1,040 a month**.'],
  ['Is Swiggy or Zomato cheaper for me?', /Say first: Zomato, for them.*₹275.*₹327/, 'Zomato, for you. One payment there takes about **₹275** on average, at Swiggy about ₹327.'],
  ['Should I get a credit card with cashback?', /no need for another/, 'No need for another. You have two cards already, and one more only pays if it gives back clearly more than its yearly fee.'],
  ['How do I save tax?', /₹40,000 a month reaches their bank, about ₹4,80,000 a year.*no income tax is due in the new regime/s, 'On your salary no income tax is due in the new regime. About **₹4,80,000** a year reaches your bank, and a salary up to ₹12,75,000 has none until March 2027. So you don’t have to buy anything to save tax.'],
  ['How much money do people my age save?', /no true figure for other people.*46%/s, 'I see only your money, so I have no true figure for others. A common aim is 20% of the pay, and a usual month leaves you **₹18,398**, 46% of yours.'],
  ['What is my net worth?', /₹24,270, as far as you can see: ₹32,730 in the bank, less ₹8,460/, '**₹24,270**, as far as I can see: ₹32,730 in the bank, less ₹8,460 owed on cards. Your investments and what is left of the loan are missing in it.'],
  ['What happens if I skip my credit card payment?', /a late fee, interest on everything.*Theirs: the SBI Card bill of ₹6,320, due on 5 Jan\. The bank has ₹32,730/s, 'A late fee, interest on everything bought from the first day, and after a while a mark on your credit score. Your bill of **₹6,320** is due on 5 January, and the bank has ₹32,730, so there is no need to miss it.'],
  ['Plan my weekend under 1000', /up to ₹500 for one good meal out, up to ₹300 for one thing to do.*₹200 for getting there/, 'Here is a weekend for **₹1,000**.\n\n- Up to ₹500 for one good meal out.\n- Up to ₹300 for one thing to do, such as a film.\n- ₹200 for getting there.\n\nA walk in a park is free.'],
  ['Is my rent too high?', /a rent up to about ₹12,000 a month is comfortable/, 'Up to about **₹12,000 a month** is comfortable on your pay of ₹40,000. How much do you pay?'],
  ['How much did I spend on food delivery vs eating out?', /eating out, 1 to 26 Dec: ₹2,429.*Food delivery, 1 to 26 Dec: ₹2,731/, 'Food delivery took **₹2,731** and eating out ₹2,429 this month.'],
  ['What is the smartest thing I can do with my money today?', /move the ₹13,731 that is free away from the spending money today, into a reserve/, 'Move the **₹13,731** that is free into a reserve today, in the bank or an FD. Every bill, budget and goal is covered already, and without pay the bank would last only about 33 days.'],
  ['I earn 40000 but never have anything left. Where am I going wrong?', /they can, and the money is there.*₹18,398/s, 'The money is there. A usual month leaves **₹18,398**, but it stays in the account you spend from. Move ₹6,630 away on payday, before spending anything.'],
  ['Should I buy a second hand bike for 45000 or keep taking autos?', /keep the rides for now\. Travel takes about ₹885 in a usual month, so ₹45,000 is more than 4 years of that/, 'Keep taking autos for now. Travel takes about **₹885** in a usual month, so ₹45,000 is more than 4 years of that, before fuel and insurance.'],
  ['Can I buy a bike for 90000?', /yes, their month carries it\..*₹2,950 a month/, 'Yes, your month carries it. Over 3 years the EMI is about **₹2,950 a month**, and up to about ₹9,100 is safe for you. The bank’s own rate decides, so take it as rough.'],
  ['Am I ready to get married next year? It will cost me 3 lakh', /₹25,000 from each.*₹13,232 a month is missing/s, 'Not at this pace. ₹3,00,000 by December takes **₹25,000** from each pay, and with the Goa trip ₹13,232 a month is missing. A later day, or letting the Goa trip wait, would close it.'],
  ['yaar is mahine kuch zyada hi kharcha ho gaya, kya karun', /in all no, ₹339 less than by this day last month.*The one thing to do now: Delivery apps/s, 'Kul milaakar nahi, pichhle mahine is din tak se **₹339** kam hai. Par Food mein ₹5,160 gaye, usual se ₹1,000 zyada. Hafte mein ek food order kam karne se har mahine ₹1,040 bachte hain.'],
  ['Is a metro pass worth it?', /single rides took ₹600 in 10 payments/, 'It is worth it if a month of it costs clearly less than what you pay now: **₹600** in 10 payments this month. Shall I look up the price in your city?'],
  ['Is it worth paying for Netflix if I also have Prime?', /only if it was opened in most of the last few weeks/, 'Only if you opened both in most of the last few weeks. Otherwise keep the one you open more, because the other can be started again on any day. I see no payment to Netflix by that name.'],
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
/** Two turns: what was answered first, the question that goes on from it, and what that has to bring. */
const ON: [string, string, string, RegExp][] = [
  ['I got a bonus of 25000, what should I do?', 'Put **₹22,500** into a reserve.', 'What if I just finish the Goa goal with it?', /yes, that works\. ₹13,250 of the ₹25,000 finishes Goa trip today, and ₹11,750 is left/],
  ['Can I retire early?', 'It depends on how much stays each month.', 'At 45. I am 28 now', /at 45 it isn't out of reach.*₹18,398 a month for 17 years is about ₹37,50,000/],
  ['Give me one challenge for this week', 'One food order fewer this week.', 'Too easy, make it harder', /none of it at all for seven days/],
  ['Plan my weekend under 1000', 'A meal out, a film and the way there.', 'Will that fit in my budget?', /yes, all of it\. Food has ₹840 left for the ₹500/],
  ['Should I buy a second hand bike for 45000 or keep taking autos?', 'Keep taking autos for now.', 'What if I take a loan for it?', /the EMI would fit.*₹1,470 a month/],
  ['Am I ready to get married next year? It will cost me 3 lakh', 'Not at this pace.', 'How much a month then?', /₹25,000 from each/],
  ['Which is better, FD or mutual fund for my emergency money?', 'An FD, because you may need it any day.', 'How much should I keep there?', /₹64,800 to ₹1,29,600 is a good emergency fund/],
];
for (const [first, answer, then, has] of ON) test(`"${then}" goes on from "${first}"`, async () => {
  const talk = newTalk();
  server.replies = [says(answer), says(answer)];
  await ask(first, talk);
  server.asked = []; server.replies = [says('Okay.'), says('Okay.')];
  await ask(then, talk);
  assert.match(given(), has);
});
test('advice with nothing worked out for it gets how their month stands, and a price of the market doesn\'t', async () => {
  server.replies = [says('Okay.'), says('Okay.')];
  await ask('Is it wise to start a small business now?');
  assert.match(given(), /For advice, this is how their month stands.*leaves ₹18,398.*Really free of that: ₹13,731/s);
  server.asked = []; server.replies = [says('Okay.'), says('Okay.')];
  await ask('What is the gold price today?');
  assert.doesNotMatch(given(), /how their month stands/);
});
test('an amount with its comma in the wrong place is written as India writes it', async () => {
  server.replies = [says('**₹1,3731** is free, and the bank has ₹32730.')];
  assert.match((await ask('How much is free to save?')).turn.say, /₹13,731/);
});
test('a year of subscriptions is those alone, and no loan or investing', async () => {
  const talk = newTalk();
  server.replies = [says('Only if you opened it in most of the last few weeks.')];
  await ask('Is it worth paying for Netflix if I also have Prime?', talk);
  server.asked = []; server.replies = [says('**₹20,976** a year for four of them.'), says('X')];
  const { turn } = await ask('So how much do I pay for subscriptions in a year?', talk);
  assert.match(given(), /20,976/); assert.doesNotMatch(given(), /95,976/);
  assert.match(turn.say, /₹20,976/);
});
test('without pay, how long the bank lasts comes first', async () => {
  server.replies = [says('About 1 month and 3 days.')];
  await ask('What happens if I lose my job tomorrow?');
  assert.match(given(), /Say this first: How long the bank lasts without pay: about 1 month and 3 days/);
});
