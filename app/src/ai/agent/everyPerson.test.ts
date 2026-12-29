import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
console.warn = () => {};

/** A month of the live demo, as the page opens it. */
const monthOf = (who: string) => {
  const file = JSON.parse(readFileSync(new URL(`../../../public/people/${who}.json`, import.meta.url), 'utf8')) as Record<string, string>;
  return { skips: [], wishes: [], otherGoals: [], told: [], watches: [], choices: {}, ...JSON.parse(file.spendiq).state } as unknown as World;
};
const ASKED = [
  'What is the smartest thing I can do with my money today?', 'What would you do if you were me?', 'How do I manage till my salary comes?', 'What EMI would be safe for me?', 'Can I afford a car?',
  'I got a bonus of 25000, what should I do?|What if I just finish the goal with it?', 'How long will my money last?', 'Can I retire early?|At 45. I am 28 now', 'Give me one challenge for this week|Too easy, make it harder',
  'What is my net worth?', 'What happens if I skip my credit card payment?', 'Plan my weekend under 1000|Will that fit in my budget?', 'Tell me my spending personality', 'Can I send 5000 to my parents every month?',
  'I want to start investing. How do I begin?', 'Why can\'t I save any money?', 'Tell me something nice about my money', 'What is my worst spending habit?', 'Tell me something about my spending that I don\'t know',
  'When do I usually spend the most?', 'Explain my month to me like I am five', 'How can I become better with money?', 'Should I buy a bike for 90000?|What if I take a loan for it?', 'I want to save 50000 by June. Is that possible?|How much a month then?',
  'How do I save tax?', 'Is it wise to start a small business now?', 'How healthy are my finances?', 'my friend wants to borrow 20000, should I give it?', 'How much money do people my age save?', 'Is my rent too high?',
];
for (const who of ['student', 'emis', 'family']) test(`advice for ${who} says no amount of nothing, and nothing that isn't a figure`, async () => {
  const l = monthOf(who);
  for (const line of ASKED) {
    const talk = newTalk();
    for (const q of line.split('|')) {
      Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
      const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(q, on, s));
      const told = server.asked[0]?.steps.flatMap((s) => s.results.map((r) => r.text)).join('\n') ?? turn.say;
      assert.ok(told, `${who}: ${q}`);
      assert.doesNotMatch(told, /NaN|undefined|Infinity|₹-|(?:up to about|takes?|leaves?|in all|just|another) ₹0(?![\d,])|\b0 days\b/, `${who}: ${q}`);
    }
  }
});
test('a card bill that is skipped is no change of a habit, whatever the lender is called', async () => {
  Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('A late fee and interest.')], found: [], shop: undefined });
  await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => monthOf('emis'), now: () => new Date(DEMO_NOW) })('What happens if I skip my credit card payment?', on, s));
  const told = server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  assert.match(told, /₹12,258, due on 30 Dec/); assert.doesNotMatch(told, /Stopping Home Credit/);
});

const asks = async (l: World, line: string) => {
  const talk = newTalk();
  let told = '';
  for (const q of line.split('|')) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [says('Okay.'), says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(q, on, s));
    told = server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
  }
  return told;
};
test('a month with nothing in it gets no verdict', async () => {
  const none = { ...monthOf('student'), spends: [], accounts: undefined, cards: [], income: [], regulars: [] } as unknown as World;
  assert.doesNotMatch(await asks(none, 'How healthy are my finances?'), /very good shape/);
  assert.match(await asks(none, 'What is my worst spending habit?'), /No payment is known here yet/);
  assert.doesNotMatch(await asks(none, 'Plan my weekend under 1000|Will that fit in my budget?'), /not all of it/);
});
test('good habits don\'t hide that money is missing today, and an unknown bank is said', async () => {
  const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, choices: {}, watches: [] };
  const bank = (amount?: number) => ({ ...l, told: seedTold.flatMap((t) => (t.kind !== 'balance' ? [t] : amount === undefined ? [] : [{ ...t, amount }])) }) as unknown as World;
  assert.match(await asks(bank(3100), 'How healthy are my finances?'), /Say first: the months are sound, but right now it is tight/);
  assert.match(await asks(bank(), 'How healthy are my finances?'), /good, as far as it can be seen/);
  assert.match(await asks(bank(-4500), 'What is my net worth?'), /the bank is overdrawn by ₹4,500, and ₹8,460 is owed on cards/);
  assert.match(await asks(bank(-4500), 'I got a bonus of 25000, what should I do?|What if I just finish the goal with it?'), /not yet\. ₹10,820 of it goes to what the bank can't pay now/);
});
