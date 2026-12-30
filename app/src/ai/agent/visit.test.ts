import assert from 'node:assert/strict';
import { test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import { check, claims } from './check.ts';
import { argsProblem, mended, unlooped } from './tools.ts';
import { limitAgain } from './payments.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { keptInYear } = await import('./followUps.ts');
const { LANGS } = await import('../../core/langs.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
console.warn = () => {};

test('he never sends money, and says so at once', async () => {
  for (const heard of ['transfer 500 to mom', 'send 2000 to Rahul', 'mummy ko 500 bhej do']) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('X')], found: [], shop: undefined });
    const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    assert.match(turn.say, /never send money/, heard); assert.equal(server.asked.length, 0);
  }
  const { sendsMoney } = await import('./visit.ts');
  for (const x of ['I want to send 5000 to my parents every month. Can I?', 'sent 500 to mom', 'how much did I send to mom?', 'can I transfer 5000 to savings?']) assert.equal(sendsMoney(x), false, x);
});

test('a rap written on one line is shown line under line', async () => {
  const { inLines, inVerse } = await import('./visit.ts');
  assert.equal(inLines('Swiggy rang,  <br>dinner came. <br/> The pan cried.', false), 'Swiggy rang,\ndinner came.\nThe pan cried.');
  assert.equal(inLines('Swiggy rang, dinner came. The pan cried.', true), 'Swiggy rang,\ndinner came.\nThe pan cried.');
  assert.equal(inLines('It took ₹2,731, once.', false), 'It took ₹2,731, once.');
  assert.ok(inVerse('write a rap about my shopping', undefined) && !inVerse('tell me a joke', undefined));
});
test('free money is never called useless, and he speaks to them', async () => {
  const { tidied } = await import('./words.ts');
  assert.equal(tidied('Abhi **₹13,731** faltu hai.'), 'Abhi **₹13,731** extra hai.');
  assert.equal(tidied('Cut one order. They have spent ₹2,731 there.'), 'Cut one order. You have spent ₹2,731 there.');
});
test('one order fewer is one in every week, and says so', async () => {
  const { withWeek } = await import('./next.ts');
  const of = () => ['₹1,040', '₹680'];
  for (const [say, so] of [
    ['One fewer food order keeps about ₹1,040 a month.', 'One fewer food order a week keeps about ₹1,040 a month.'],
    ['Cut one order. It keeps ₹1,040 a month.', 'Cut one order a week. It keeps ₹1,040 a month.'],
    ['Ek order kam karne se har mahine ₹1,040 bachenge.', 'Hafte mein ek order kam karne se har mahine ₹1,040 bachenge.'],
    ['एक ऑर्डर कम करने से हर महीने ₹1,040 बचेंगे।', 'हफ़्ते में एक ऑर्डर कम करने से हर महीने ₹1,040 बचेंगे।'],
    ['One fewer order a week keeps ₹1,040 a month.', 'One fewer order a week keeps ₹1,040 a month.'],
    ['One fewer online order a month keeps ₹900.', 'One fewer online order a month keeps ₹900.'],
    ['One fewer order keeps about ₹260.', 'One fewer order keeps about ₹260.'],
  ]) assert.equal(withWeek(say, of), so);
});
test('a day beside its date is the right one', async () => {
  const { rightDays } = await import('./likely.ts');
  const now = new Date(2026, 11, 26, 23, 4);
  for (const [say, so] of [
    ['₹299 is due today, 27 December.', '₹299 is due tomorrow, 27 December.'],
    ['It renews on 27 December, just in three days.', 'It renews on 27 December, just tomorrow.'],
    ['Your card is due today, 5 January.', 'Your card is due on 5 January.'],
    ['Pay it by 5 January, in 10 days.', 'Pay it by 5 January, in 10 days.'],
    ['It is due tomorrow, 27 December.', 'It is due tomorrow, 27 December.'],
    ['Today you have ₹840 left till 31 December.', 'Today you have ₹840 left till 31 December.'],
    ['until your pay on 2027-01-07.', 'until your pay on 7 January 2027.'],
  ]) assert.equal(rightDays(say, now), so);
});










test('a reminder right after a bill is made, and one that was not made is never told', async () => {
  const talk = newTalk();
  const ask = async (heard: string, ...replies: string[]) => {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: replies.map((x) => says(x)), found: [], shop: undefined });
    return (await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s))).turn;
  };
  await ask('mera sbi card ka bill abhi bhar do', 'Main pay nahi kar sakta. Poora bill **₹6,320** hai, 5 January tak.');
  const made = await ask('theek hai, yaad dila dena');
  assert.equal(made.by, 'phone');
  assert.ok(made.cards.length);
  assert.ok(claims('Main aapke liye reminder set kar raha hoon.') && claims("I'm setting a reminder for you.") && !claims('Aap reminder set kar sakte hain.'));
});

test('he speaks to them, and not of them', () => {
  const said = (say: string, heard: string) => check({ say, show: [] }, { known: new Set([150_000]), sources: [], names: undefined as never, heard }).say;
  assert.match(said('Haan, yeh unke kaam ka ho sakta hai. Pehle unhe regime dekhna hai.', 'mere kaam ka hai?'), /aapke kaam.*aapko regime/);
  assert.match(said('Haan, unke paas abhi paise kam hain.', 'mera dost paise maang raha hai, du kya?'), /unke/);
});


test('a good answer that ends in a loop is kept without it', () => {
  const loop = 'सबसे पहले बजाज फाइनेंस की EMI ₹2,400 दीजिए। बीमा भी समय पर रखें।' + '  ।'.repeat(300);
  assert.equal(unlooped(loop), 'सबसे पहले बजाज फाइनेंस की EMI ₹2,400 दीजिए। बीमा भी समय पर रखें।');
  assert.equal((mended('answer', { say: loop, show: [] }) as { say: string }).say.length < 80, true);
  for (const x of ['A crore is ₹10000000, and that is a lot.', 'Yes, it fits. ₹840 is left.', '- One\n- Two\n- Three', 'word '.repeat(140).trim()]) assert.equal(unlooped(x), x);
});



test('every title the phone gives a sum of its own passes the server', async () => {
  const before = { say: 'All four keep **₹1,748 a month**.', cards: [], heard: 'x' } as never;
  for (const lang of LANGS) { const read = keptInYear('how much in a year?', before, lang); assert.equal(read && argsProblem(read.name, read.args), undefined, lang); assert.ok(read, lang); }
});


test('a budget made again after a question about it is the same budget', () => {
  const cats = seedCategories as never;
  assert.deepEqual(limitAgain('ok make it 5500', ['set my food budget to 5000', 'is that too strict?'], cats), { budget: 'food', amount: 5500 });
  assert.equal(limitAgain('ok make it 5500', ['set my food budget to 5000', 'can I buy shoes for 3000?'], cats), undefined);
});
