import assert from 'node:assert/strict';
import { test } from 'node:test';
import './pretend.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import { newTalk, type ToolCtx, type World } from './context.ts';

const { asksOrder, needsIn, pricedThing } = await import('./hints.ts');
const { moneyText, orderText } = await import('./facts.ts');
const { factRead } = await import('./plainFacts.ts');
const { goesOnAbout, rememberComing } = await import('./coming.ts');

const now = new Date(DEMO_NOW);
const sample = { spends: [...earlierSpends, ...seedSpends], categories: seedCategories, goal: seedGoal, profile: seedProfile, skips: seedSkips, told: seedTold, choices: {}, watches: [] } as never as World;
/** The same month with another amount in the bank. */
const withBank = (amount: number): World => ({ ...sample, told: sample.told!.map((t) => (t.kind === 'balance' ? { ...t, amount } : t)) });
const ctxOf = (heard: string, l = sample, talk = newTalk()) => ({ id: 'c1', l, now, lang: 'en-IN', heard, earlier: '', talk, signal: new AbortController().signal, known: new Set(), given: new Set() }) as never as ToolCtx;

test('who is short until payday is told that the pay comes before the bill', () => {
  const said = orderText(ctxOf('how do I pay the card and the EMI?', withBank(3100)))!;
  assert.ok(said.fits);
  assert.match(said.text, /^Say this first: their pay, usually ₹40,000, comes on 1 Jan\. That is before the SBI card bill, ₹6,320 on 5 Jan and the Bajaj Finance EMI, ₹2,400 on 7 Jan/);
  // Nobody is sent to the bank for more time when the pay is there before the bill.
  assert.doesNotMatch(moneyText('free', ctxOf('will I make it to payday?', withBank(3100))), /ask the lender|minimum on a card/);
});
test('without that pay, what can’t wait comes first and the pay is not counted', () => {
  const said = orderText(ctxOf('if I earn nothing next month, how do I pay the card?', withBank(3100)))!;
  assert.ok(!said.fits);
  assert.match(said.text, /2\. the Bajaj Finance EMI.*3\. at least the minimum of the SBI card bill, ₹320 by 5 Jan/);
  assert.doesNotMatch(said.text, /40,000/);
  const talk = newTalk(); talk.noPay = 3;
  assert.ok(!orderText(ctxOf('how do I pay the card then?', withBank(3100), talk))!.fits);
});
test('questions about what to pay first are told from questions about what was paid', () => {
  for (const s of ['How do I cover the card bill then?', 'कार्ड का बिल और EMI दोनों कैसे भरूँ?', 'पहले कौन सा भरूँ?', 'What can wait and what cannot?', 'pehle kya bharu', 'आधी कोणतं बिल भरू?']) assert.ok(asksOrder(s), s);
  for (const s of ['did I pay my card bill', 'how much EMI do I pay', 'which card should I use at DMart', 'what should I stop first', 'my first salary']) assert.ok(!asksOrder(s), s);
});
test('a wedding is planned from the pays before it, beside the goal, and "both" goes on about it', async () => {
  const talk = newTalk();
  const heard = 'Feb mein ek shaadi bhi hai, 15000 lagega. kaise jodun?';
  rememberComing(talk, heard, pricedThing(heard), now);
  const { text } = await needsIn(heard, sample, now, 'en-IN', talk)![0].run!(ctxOf(heard, sample, talk));
  assert.match(text, /2 pays come, on 1 Jan and 1 Feb: ₹7,500 from each/);
  assert.match(text, /Goa trip takes ₹6,630 a month to be on time, so both together take ₹14,130 a month\.\nA usual month leaves ₹18,398, so both fit, with ₹4,268 a month to spare/);
  const after = 'Goa aur shaadi dono ho payega?';
  rememberComing(talk, after, pricedThing(after), now);
  assert.ok(goesOnAbout(talk, after));
  assert.equal((await needsIn(after, sample, now, 'en-IN', talk)![0].run!(ctxOf(after, sample, talk))).text, text);
  for (const s of ['I spent 15000 on a wedding', 'plan January for me, I want to save ₹10,000']) assert.equal(pricedThing(s), undefined, s);
});
test('how long an emergency fund takes is worked out, and a bank that isn’t known is never guessed', async () => {
  const { text } = await factRead('How big should my emergency fund be?', sample, now, 'en-IN')!.run!(ctxOf('How big should my emergency fund be?'));
  assert.match(text, /₹11,768 is left for this\. The first ₹64,800 is there in about 6 months/);
  const unknown = { ...sample, told: sample.told!.filter((t) => t.kind !== 'balance') } as World;
  assert.match((await needsIn('Just guess roughly', unknown, now, 'en-IN')![0].run!(ctxOf('Just guess roughly', unknown))).text, /can't guess it/);
  assert.equal(needsIn('Just guess roughly', sample, now, 'en-IN'), undefined);
});
