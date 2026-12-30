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
test('room in a budget is no yes while the bank is short or not known', async () => {
  const yes = await ask('Can I order dinner?', []);
  assert.match(yes.turn.say, /up to \*\*₹840\*\*/);
  assert.equal(yes.asked.length, 0);
  for (const l of [withBank(-4500), noBank]) {
    const alone = await ask('Can I order dinner?', [], { l, ai: false });
    assert.doesNotMatch(alone.turn.say, /^Yes|up to/);
    assert.equal((await ask('Can I order dinner?', ['Better not today.'], { l })).turn.by, 'ai', 'he weighs the bank and the budget himself');
  }
});

test('"when do I pay it?" is of the bill that is named', async () => {
  const read = async (heard: string) => (await ask(heard, [], { ai: false })).turn.say;
  assert.match(await read('When do I have to pay my EMI?'), /2,400[^]*7 Jan/);
  assert.match(await read('When do I have to pay my card bill?'), /6,320[^]*5 Jan/);
});

test('an old bill of one card hides nothing about the others', () => {
  const l = { ...base, told: [...seedTold, { kind: 'bill', account: 'Axis 41', amount: 3100, at: '2026-11-22T08:00:00', due: '2026-12-10' }] } as World;
  const text = sheetOf({ l, now: NOW, talk: newTalk(), heard: '', lang: 'en-IN' } as never).lines.join('\n');
  assert.match(text, /SBI Card: a bill of ₹6,320 is due on 5 Jan/);
  assert.match(text, /Whether Axis card is late can't be told/);
  assert.doesNotMatch(text, /no bill that was seen is late/);
});

test('a sum uses the amount he read, and not another one behind it', async () => {
  const { talk } = await ask('What bills are coming up?', [], { ai: false });
  const [[id, text]] = [...talk.saw.values()].flat().map((r) => [r.id, r.text]);
  assert.equal(`₹${talk.values.get(id)!.toLocaleString('en-IN')}`, /₹[\d,]+/.exec(text)![0]);
});
