import assert from 'node:assert/strict';
import test from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { sheetOf } = await import('./sheet.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

/** What a review of the whole design found: right figures in front of him, and a false answer that still got out. */
const NOW = new Date(DEMO_NOW);
const base = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: [], wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const withBank = (amount: number): World => ({ ...base, told: [...seedTold, { kind: 'balance', account: seedTold.find((r) => r.kind === 'balance')!.account, amount, at: DEMO_NOW }] }) as World;
const noBank = { ...base, told: seedTold.filter((r) => r.kind !== 'balance') } as World;

const ask = async (heard: string, replies: string[], { l = base, talk = newTalk(), ai = true } = {}) => {
  Object.assign(server, { mode: ai ? 'live' : 'off', standIn: false, asked: [], searched: [], replies: replies.map((x) => says(x)), found: [], shop: undefined });
  const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai, ledger: () => l, now: () => NOW })(heard, on, s));
  return { turn, talk, asked: server.asked };
};
/** Whether an answer stands as he wrote it, asked about the sample month. */
const stands = async (heard: string, say: string, l = base) => (await ask(heard, [say, 'X', 'X'], { l })).asked.length === 1;

const FALSE: [string, string, World?][] = [
  ['What is my free money?', 'You have **₹0** free right now.'],
  ['What is my free money?', 'You have **₹13,731** free because all your card bills are paid.'],
  ['How much is in my bank?', 'I don’t know, because your bank has not shared a balance.'],
  ['How much did I spend this month?', 'You spent **₹13,310** this month.'],
  ['How much do I owe on my card?', 'Your SBI card bill of **₹6,320** is due on 1 January.'],
  ['Is any bill late?', 'Yes, your SBI card bill is overdue.'],
];
test('a false answer is sent back, though its figures are ones he read', async () => {
  for (const [heard, say, l] of FALSE) assert.equal(await stands(heard, say, l), false, say);
});
const TRUE: [string, string][] = [
  ['What is my free money?', '**₹13,731** is free, after the card bill and what the budgets still need.'],
  ['How much did I spend this month?', 'You spent **₹14,260** this month, and ₹13,310 of it from your budgets.'],
  ['How much do I owe on my card?', 'Your SBI card bill of **₹6,320** is due on 5 January.'],
  ['When is my card due?', 'Your card bill is due on **5 January**, after your pay on 1 January.'],
  ['Is any bill late?', 'No, none of your bills is late.'],
];
test('the true answers beside them stand', async () => {
  for (const [heard, say] of TRUE) assert.ok(await stands(heard, say), say);
});

test('room in a budget is no yes while the bank is short or not known', async () => {
  const yes = await ask('Can I order dinner?', []);
  assert.match(yes.turn.say, /up to \*\*₹840\*\*/);
  assert.equal(yes.asked.length, 0);
  for (const l of [withBank(-4500), noBank]) {
    const alone = await ask('Can I order dinner?', [], { l, ai: false });
    assert.doesNotMatch(alone.turn.say, /^Yes|up to/);
    // He weighs the bank and the budget himself, with both in front of him.
    const { asked } = await ask('Can I order dinner?', ['Better not today.'], { l });
    assert.match(asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n'), /no yes yet/);
  }
});

test('"when do I pay it?" is of the bill that is named', async () => {
  const read = async (heard: string) => (await ask(heard, ['Soon.'])).asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  assert.match(await read('When do I have to pay my EMI?'), /Say this first: ₹2,400 by 7 Jan/);
  assert.match(await read('When do I have to pay my card bill?'), /Say this first: ₹6,320 by 5 Jan/);
});

test('an old bill of one card hides nothing about the others', () => {
  const l = { ...base, told: [...seedTold, { kind: 'bill', account: 'Axis 41', amount: 3100, at: '2026-11-22T08:00:00', due: '2026-12-10' }] } as World;
  const text = sheetOf({ l, now: NOW, talk: newTalk(), heard: '', lang: 'en-IN' } as never).lines.join('\n');
  assert.match(text, /SBI Card: a bill of ₹6,320 is due on 5 Jan/);
  assert.match(text, /Whether Axis card is late can't be told/);
  assert.doesNotMatch(text, /no bill that was seen is late/);
});

test('a sum uses the amount he read, and not another one behind it', async () => {
  const { talk } = await ask('What bills are coming up?', ['Your card bill is next.']);
  const [[id, text]] = [...talk.saw.values()].flat().map((r) => [r.id, r.text]);
  assert.equal(`₹${talk.values.get(id)!.toLocaleString('en-IN')}`, /₹[\d,]+/.exec(text)![0]);
});
