import assert from 'node:assert/strict';
import test from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

/** How a talk goes on. Only he has read what came before, so the phone acts alone on a later sentence only when it is whole by itself. */
const NOW = new Date(DEMO_NOW);
const friend = { id: 'friend-1', merchant: 'Rohit Sharma', amount: 25_000, at: '2026-11-04T10:00:00', categoryId: 'none', source: 'sms' };
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends, friend], skips: [], wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const chat = () => {
  const talk = newTalk();
  return async (heard: string) => {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
    const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => NOW })(heard, on, s));
    return { turn, talk, calls: server.asked.flatMap((x) => x.steps.flatMap((y) => y.calls)), read: [...(server.asked[0]?.brief.money ?? []), ...(server.asked[0]?.steps.flatMap((y) => y.results.map((r) => r.text)) ?? [])].join('\n') };
  };
};
const isLog = (x: { name: string; args: unknown }) => x.name === 'do' && (x.args as { what?: string }).what === 'log';

test('an unclear sentence in the middle of a talk adds no payment', async () => {
  for (const heard of ['wo bol raha 20 hi the', 'nahi 300 tha shayad', '25 savira phone tagobahuda']) {
    const say = chat();
    await say('how much did I spend on food?');
    const { turn, calls } = await say(heard);
    assert.ok(!calls.some(isLog) && !turn.cards.some((c) => c.is === 'done'), heard);
  }
});

test('a payment told in so many words is added at any time', async () => {
  const say = chat();
  await say('how much did I spend on food?');
  for (const heard of ['chai 20', 'paid 300 for lunch']) assert.ok((await say(heard)).turn.cards.some((c) => c.is === 'done'), heard);
});

test('a payment they remember is looked back at, and is nothing to buy', async () => {
  const { calls, read } = await chat()('rohit ko 25k diye the yaad hai?');
  assert.ok(!calls.some((x) => x.name === 'do'));
  assert.match(read, /₹25,000/);
});

test('money for a person is weighed against what is free, and no budget is asked', async () => {
  const say = chat();
  for (const heard of ['rohit 5000 maang raha hai, de du?', 'chhodo. rohit ko 5000 diye to kitna bachega?']) {
    const { turn, read } = await say(heard);
    assert.equal(turn.by, 'ai', heard);
    assert.match(read, /₹8,731/, heard);
    assert.doesNotMatch(read, /moves from|uses up/, heard);
  }
});

test('a purchase keeps its day when it is spelled in English letters, so the next price still works', async () => {
  const say = chat();
  await say('shoes 2000 ke le lu kya?');
  const { talk } = await say('1500 ke?');
  assert.doesNotMatch(JSON.stringify(talk.last), /NaN/);
});

test('what they keep outside the budgets gets a yes from what is free', async () => {
  assert.match((await chat()('can I afford a 5000 gift outside my budgets?')).read, /yes, and no budget is touched\. ₹13,731 is free .* and ₹8,731 of that stays/);
});

test('an amount of a lakh or more goes through in a sum', async () => {
  const { argsProblem, mended } = await import('./tools.ts');
  const { workOut } = await import('../../core/sum.ts');
  const args = mended('work_out', { what: 'sum', sum: '540000/12 - 2000', title: 'Pay', unit: 'rupees' }) as { sum: string };
  assert.equal(argsProblem('work_out', args), undefined);
  assert.equal(workOut(args.sum, () => undefined), 43_000);
});
