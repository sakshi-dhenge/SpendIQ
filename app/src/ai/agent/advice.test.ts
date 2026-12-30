import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const { couldBeBetter } = await import('./better.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string, talk = newTalk()) => watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
const given = () => server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

/** What the model is given for a question, and an answer made of it that has to reach them as it is. */
const RIGHT: [string, RegExp, string][] = [
  ['How much do I owe?', /₹8,460 on the card\.\nOf that: SBI Card: a bill of ₹6,320 is due on 5 Jan/, 'You owe **₹8,460** on your cards. Of that, ₹6,320 is the bill due on 5 January, and the rest was bought after it. There is also the Bajaj Finance loan at ₹2,400 a month. I can’t see how much of it is left. Your bank has ₹32,730, so the cards are covered.'],
  ['Give me a new year resolution for my money', /The resolution: Delivery apps.*Over a year the first keeps about ₹12,480/s, 'One fewer food order a week. It keeps about **₹1,040 a month**, and over a year that is about ₹12,480. It is the habit that keeps the most for you, and one slip doesn’t break it.'],
  ['naye saal mein paise kaise bachau?', /The resolution/, 'Naye saal ka ek chhota sankalp: hafte mein ek food order kam. Isse mahine ke lagbhag **₹1,040** bachenge, yaani saal bhar mein lagbhag ₹12,480.'],
  ['Am I rich?', /Say first: mostly healthy, 6 of 7/, 'Mostly healthy. Everything due is covered, and **₹13,731** is free after it. A usual month leaves ₹18,398 of your ₹40,000 pay. The one thing to work on is a reserve: put a fixed sum aside on every payday.'],
  ['I spend too much on weekends, help me', /decide on Friday which one thing/, 'Yes, more at weekends. They took ₹12,850 of ₹30,039 in the last 8 weeks. That is 43% of the spending in 29% of the days. AJIO alone took ₹2,801 at weekends in that span.\n\nDecide on Friday which one thing this weekend is for, and what it may cost.'],
  ['How can I spend smarter on groceries?', /in one or two larger ones a week/, 'Order less often, not less food. Quick deliveries took **₹2,150** in 6 orders this month, and shop visits ₹1,950 in 4.\n\nKeep a list, and order it once a week or fetch it in one shop visit. Every small order carries its own fee.'],
  ['Will I be able to buy a house in 5 years?', /With it, about ₹9,298 would stay/, 'Not yet. Your month carries an EMI of up to about **₹9,100**, and that is a home loan of only about ₹10,40,000 over 20 years. With it, about ₹9,298 of a usual month would stay. If you put the same ₹9,100 aside every month for 5 years, you have about ₹5,40,000 for a down payment, before any growth.'],
  ['What should I do if I earn less this month?', /1\. Paid first, whatever comes in/, 'Pay what has to be paid first: food, home, the EMI of ₹2,400 and the card bill of **₹6,320** by 5 January. Then pause the subscriptions, ₹1,748 a month, and the investing of ₹3,000, which stays yours. The reserve is for what is still missing, and a new loan comes last.'],
  ['Will I reach my Goa goal on time?', /Say this first: yes, on time, because it takes ₹6,630 a month/, 'Yes, on time. The Goa trip needs **₹6,630 a month**, and a usual month leaves ₹18,398. ₹13,250 is still to save by 26 February 2027.'],
  ['What is my worst spending habit?', /Say first which one.*Delivery apps: ₹2,731/, 'Delivery apps. They took **₹2,731** in 10 orders this month, the most of what you choose yourself. One fewer food order a week keeps about ₹1,040 a month.'],
  ['How do I stop ordering so much food?', /how to change this habit: Delivery apps/, 'Take your saved card out of the app, so every order needs a moment.\n\nTurn off its notifications too. One fewer order a week keeps about **₹1,040 a month**.'],
  ['salary aane tak kaise manage karun?', /Say this first: it reaches\. Pay comes on 1 Jan, in 6 days/, 'Paise pahunch jayenge. Salary **1 January** ko aati hai, aur bank mein ₹32,730 hain.\n\n- ₹299 Video streaming ke liye rakhiye.\n- Food mein ₹840 bache hain, usi mein rahiye.\n- Kapde ya gadget 1 January ke baad lijiye.'],
  ['What EMI would be safe for me?', /Say this first: up to about ₹9,100 a month/, 'Up to about **₹9,100 a month**, and less is safer. With the ₹2,400 you already pay it stays under 40% of your ₹40,000 pay, and it takes at most half of the ₹18,398 a usual month leaves.'],
  ['Can I afford a car?', /car loan of about ₹4,30,000 over 5 years/, 'It depends on the price. Your month carries an EMI of up to about **₹9,100**, which is a car loan of about ₹4,30,000 over 5 years. Fuel, insurance and service come on top. What price do you have in mind?'],
  ['Is it better to rent or buy a house on my salary?', /rent for now, unless a home there costs about ₹13,00,000 or less/, 'Rent for now, unless a home there costs about **₹13,00,000** or less. A safe EMI for you is ₹9,100, and that carries a home loan of about ₹10,40,000 over 20 years.'],
  ['Is this a good time to buy gold?', /nobody can tell whether now is the right time.*reserve comes before it/s, 'Nobody can tell whether now is the right time, so don’t rush. For you a reserve comes first: three usual months are **₹64,800**, and the bank would last about 33 days without pay. Of the ₹13,731 that is free now, most belongs there.'],
  ['I spent too much on dinner yesterday, feeling guilty', /one kind sentence/, 'One dinner doesn’t decide your month, and looking at it is the hard part. You still have **₹840** in Food till 31 December. Cook tonight and it evens out.'],
  ['My salary goes up by 5000 from January. What should I do with it?', /that half does: Goa trip is reached on 9 February 2027 instead of 26 February/, 'Decide before the first one comes. Move half, **₹2,500**, away on payday: the Goa trip is then reached on 9 February instead of 26 February. The other half is for your month.'],
  ['Make me a budget for January', /₹11,200 for a month of everyday spending.*Food ₹3,100/, '**₹11,200** a month for everyday spending: Groceries ₹4,200, Food ₹3,100, Shopping ₹3,100 and Travel ₹800. ₹8,258 goes for what is fixed, and ₹20,542 of your pay stays.'],
  ['Can I send 5000 to my parents every month?', /Say this first: yes\. A usual month leaves ₹18,398, and with ₹5,000 more going out ₹13,398 still stays/, 'Yes. A usual month leaves ₹18,398, so after **₹5,000** to your parents ₹13,398 still stays, and the Goa trip still fits. Let it leave on payday.'],
  ['I want to start investing. How do I begin?', /up to about ₹5,800 a month.*they have begun.*no advice on one product/s, 'You have begun already, with ₹3,000 a month. Up to about **₹5,800 a month** is easy to keep up for you.\n\n- First a reserve of three usual months in a deposit.\n- Money needed within three years stays in a deposit too.\n- Only what can stay for many years goes to a broad index fund, which can fall as well as rise.'],
  ['my friend wants to borrow 20000, should I give it?', /not all of it, ₹13,731 at the most/, 'Not all of it. **₹13,731** is free in the bank today, so that is the most you could lend, and only if you can do without it. Agree on a day in a message.'],
  ['I need a laptop for 55000 by March. Make a plan', /by March 3 pays come.*₹18,340 from each is enough.*₹6,572 a month is missing/s, 'By March 3 pays come, so it takes **₹18,340** from each. With the Goa trip that is ₹24,970 a month, ₹6,572 more than a usual month leaves. The ₹13,731 that is free today can go towards it, or the Goa trip can come later.'],
  ['I want to save 50000 by June. Is that possible?', /₹8,340 from each is enough.*both fit/s, 'Yes. By June 6 pays come, and **₹8,340** from each is enough. The Goa trip fits beside it, with ₹3,428 a month to spare.'],
  ['kya main weekend pe zyada kharch karta hoon?', /yes, more at weekends/, 'Haan, weekend par zyada. Pichhle 8 hafton mein weekend par **₹12,850** gaye, yaani kul kharch ka 43%, sirf 29% dinon mein.'],
];
for (const [q, has, answer] of RIGHT) test(`${q} is worked out, and a right answer stands`, async () => {
  server.replies = [says(answer), says('X')];
  const { turn } = await ask(q);
  assert.match(given(), has);
  assert.equal(turn.say.replace(/\s+/g, ' '), answer.replace(/\s+/g, ' '), JSON.stringify(server.asked.at(-1)?.steps.at(-1)?.results.at(-1)?.text));
});
test('"can I eat out tonight?" is answered by the phone from Food', async () => {
  for (const q of ['Can I eat out tonight?', 'kya main aaj bahar kha sakta hoon?']) {
    const { turn } = await ask(q);
    assert.deepEqual([turn.by, server.asked.length], ['phone', 0], q);
    assert.match(turn.say, /840/, q);
  }
});
/** Said by the model in a run, and none of it so. */
const WRONG: [string, string, string][] = [
  ['Does the 50 30 20 rule work for my salary?', 'Yes. Your usual month is ₹8,385.', 'Yes. Your needs take **₹8,385**, 21% of your pay.'],
  ['Which subscriptions should I cancel?', 'Stopping video streaming and the health plan together saves ₹1,800 a year.', 'Start with the health plan, if you no longer use it.'],
];
for (const [q, wrong, right] of WRONG) test(`"${wrong}" is sent back`, async () => {
  server.replies = [says(wrong), says(right), says(right)];
  const { turn } = await ask(q);
  assert.equal(turn.say, right);
  assert.match(server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.filter((r) => r.id === 'answer').map((r) => r.text))).join('\n'), /This can't stand/);
});
test('how to break it goes on about the habit just named', async () => {
  const talk = newTalk();
  server.replies = [says('Delivery apps. They took **₹2,731** in 10 orders this month.')];
  await ask('What is my worst spending habit?', talk);
  server.asked = []; server.replies = [says('Turn off the notifications of Swiggy and Zomato.')];
  await ask('How do I break it?', talk);
  assert.match(given(), /how to change this habit: Delivery apps/);
});
test('a verdict left out, a change without its name and their budgets in a question about the market are worth one more try', () => {
  const told = 'Say this first: yes, on time, because it takes ₹6,630 a month.';
  assert.equal(couldBeBetter('You have ₹9,250 saved. ₹13,250 is still to save.', 'Will I reach my Goa goal on time?', undefined, told).length, 1);
  for (const say of ['Yes. It takes ₹6,630 a month.', 'You are on time, at ₹6,630 a month.', 'हाँ, समय पर।', 'Haan, 26 February tak ho jayega.', 'ஆம், சரியான நேரத்தில்.']) assert.equal(couldBeBetter(say, 'Will I reach my Goa goal on time?', undefined, told).length, 0, say);
  assert.equal(couldBeBetter('एक काम से ₹1,040 हर महीने बच सकते हैं।', 'इसे कम करने का आसान तरीका बताइए').length, 1);
  assert.equal(couldBeBetter('हफ़्ते में एक ऑर्डर कम करने से ₹1,040 हर महीने बच सकते हैं।', 'इसे कम करने का आसान तरीका बताइए').length, 0);
  assert.equal(couldBeBetter('I could not see today’s price. You have ₹840 left in Food.', 'What is the gold price today?').length, 1);
  assert.equal(couldBeBetter('Around the festivals it moves a lot, so look on the day you buy.', 'What is the gold price today?').length, 0);
});

test('half of it, and the interest of it, are answered from what the chat is about', async () => {
  for (const [first, then, right] of [
    ['food pe is mahine kitna kharch hua?', 'aadha kar du toh?', 'Khane par aadha kharch karne se mahine ke **₹2,080** bachenge, aur Goa trip 15 din pehle, 11 February ko poora hoga.'],
    ['Should I pay just the minimum on my card this time?', 'How much interest is that?', 'About **₹250 a month**, on the ₹6,000 that stays open after the minimum of ₹320. Your own rate is printed on the card statement. Paying all ₹6,320 by 5 January costs no interest.'],
  ]) {
    const talk = newTalk();
    server.replies = [says('Okay.'), says('Okay.')];
    await ask(first, talk);
    server.asked = []; server.replies = [says(right)];
    const { turn } = await ask(then, talk);
    assert.equal(server.asked.length, 1, then); assert.ok(turn.say.includes(right.slice(0, 30)), turn.say);
  }
});
test('a deposit has no rate that nobody looked up', async () => {
  const rate = 'I couldn’t check today’s rate, and the bank’s own website has it.';
  for (const guess of ['An FD pays about 6 to 7 percent now.', 'साधारणपणे FD वर 6 ते 7 टक्के मिळतात.', 'A savings account gives you 3%.']) {
    server.asked = []; server.replies = [says(`${rate} ${guess}`), says(`${rate} ${guess}`)];
    const { turn } = await ask('Where should I keep my emergency money?');
    assert.doesNotMatch(turn.say, /percent|टक्के|%/, guess); assert.match(turn.say, /website/);
  }
});
