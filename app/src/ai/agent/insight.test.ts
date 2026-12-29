import assert from 'node:assert/strict';
import { test } from 'node:test';
import './pretend.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { newTalk, type ToolCtx, type World } from './context.ts';

const { needsIn, plansOne } = await import('./hints.ts');
const { goalText } = await import('./facts.ts');
const { aboutApp } = await import('./plainWords.ts');
const { keptInYear } = await import('./followUps.ts');
const { readScreen } = await import('../../services/screenRead.ts');

const now = new Date(DEMO_NOW);
const sample = { spends: [...earlierSpends, ...seedSpends], categories: seedCategories, goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, skips: seedSkips, told: seedTold, choices: {}, watches: [] } as never as World;
const ctxOf = (heard: string, l = sample, talk = newTalk()) => ({ id: 'c1', l, now, lang: 'en-IN', heard, earlier: '', talk, signal: new AbortController().signal, known: new Set(), given: new Set() }) as never as ToolCtx;
const told = async (q: string, l = sample, talk = newTalk()) => (await needsIn(q, l, now, 'en-IN', talk)![0].run!(ctxOf(q, l, talk))).text;
const said = (heard: string, say: string) => { const talk = newTalk(); talk.turns.push({ id: 't1', at: '', heard, lang: 'en-IN', say, cards: [], by: 'ai' }); return talk; };

test('the health of their money is a verdict, what is good, and one thing to begin with', async () => {
  const text = await told('How healthy are my finances?');
  assert.match(text, /^Say first: mostly healthy, \d of \d signs are good\./);
  assert.match(text, /leaves ₹18,398 of ₹40,000 pay, 46%/);
  assert.match(await told('What is the one thing worrying you most?'), /only this one: without pay the bank would last about 3\d days/);
});
test('normal is their own usual, weekends are counted by the day, and the rule is on their own pay', async () => {
  assert.match(await told('Is that normal for me?'), /Food ₹5,160, where a usual whole month takes ₹4,160, so ₹1,000 more/);
  assert.match(await told('kya main weekend pe zyada kharch karta hoon?'), /^Say first: yes, more at weekends\. Weekends took ₹12,850 of ₹30,039 in the last 8 weeks\. That is 43% of the spending in 29% of the days/);
  const rule = await told('Does the 50 30 20 rule work for my salary?');
  // The three parts are all of the pay, with the investing in what is kept.
  assert.match(rule, /₹8,385, 21%.*₹10,217, 26%.*₹21,398, 53%/s);
  assert.equal(8385 + 10217 + 21398, 40_000);
});
test('a raise is split before it comes, a roast is about what they really did, and one plan is chosen to stop', async () => {
  assert.match(await told('My salary goes up by 5000 from January. What should I do with it?'), /half, ₹2,500, moved away on payday.*\nWhat that half does: Goa trip is reached on 9 February 2027 instead of 26 February 2027\.\nAfter that the same half .*₹64,800, which takes 26 months/);
  assert.match(await told('Roast my spending'), /Swiggy 6 times, ₹1,831/);
  assert.match(await told('Which subscriptions should I cancel?'), /so choose: name the one to look at first/);
  assert.match(goalText(ctxOf('Will I reach my Goa goal on time?')), /Say this first: yes, on time, because it takes ₹6,630 a month/);
});
test('2,000 more every month goes on about the goal just told of, and a year is twelve of the month just said', async () => {
  const talk = said('Will I reach my Goa goal on time?', 'Yes, on time, at ₹6,630 a month for the Goa trip.');
  assert.match(await told('What if I add 2000 more every month?', sample, talk), /₹2,000 more every month: reached on 12 February 2027, 14 days sooner, about 2 weeks/);
  const before = said('Which subscriptions should I cancel?', 'Four of them take **₹1,748 a month** together.').turns[0];
  assert.deepEqual(keptInYear('How much would that save in a year?', before, 'en-IN')?.args, { what: 'sum', sum: '1748*12', title: 'In a year you would keep', unit: 'rupees' });
  const two = said('Which subscriptions should I cancel?', 'Cancel the health plan first, **₹1,200 a month**. Then video streaming, ₹299 a month.').turns[0];
  assert.equal((keptInYear('How much would that save in a year?', two, 'en-IN')?.args as { sum: string }).sum, '1499*12');
  const unsure = said('Which subscriptions should I cancel?', 'All four take ₹1,748 a month together. The health plan is ₹1,200 a month.').turns[0];
  assert.equal(keptInYear('How much would that save in a year?', unsure, 'en-IN'), undefined);
});
test('what is sent and how safe it is, the phone says itself, and never that nothing is sent', () => {
  for (const q of ['Is my bank data safe with you?', 'Do you send my payments to an AI?', 'does my data go to a server?', 'what does the AI see?', 'क्या मेरा डेटा AI को जाता है?', 'माझा डेटा कोणाला पाठवता का?']) assert.match(aboutApp(q, false, false, 'en-IN')?.say ?? '', /Sarvam’s AI with the shops, amounts and dates/, q);
  for (const q of ['is it safe to invest in shares?', 'send me the list of my payments', 'did my payment go to Swiggy?', 'how much did I give the company']) assert.equal(aboutApp(q, false, false, 'en-IN'), undefined, q);
  assert.match(aboutApp('How is this different from ChatGPT?', false, false, 'en-IN')!.say, /^Those know about money in general\. I know your month/);
});
test('a thing with a price is worked out by the phone, asked or told', () => {
  const one = (q: string) => plansOne(readScreen(q, undefined, sample, now).screen, q, now);
  for (const q of ['Can I buy a new phone for 20,000?', 'क्या मैं नया फ़ोन ले सकता हूँ 20,000 का?']) assert.ok(one(q), q);
  for (const q of ['Should I buy a 60,000 phone on EMI?', 'if I buy a phone for 20,000 will I reach my goal?']) assert.ok(!one(q), q);
});
