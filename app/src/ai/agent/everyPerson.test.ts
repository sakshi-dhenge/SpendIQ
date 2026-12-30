import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ready, says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW } = await import('../../core/seed.ts');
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
      Object.assign(server, { mode: 'live', asked: [], replies: [] });
      const { turn } = await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: false, ledger: () => l, now: () => new Date(DEMO_NOW) })(q, on, s));
      const told = [turn.say, ...turn.cards.flatMap((c) => (c.is === 'answer' ? [c.a.headline, c.a.after, c.a.text] : []))].join('\n');
      assert.ok(told, `${who}: ${q}`);
      assert.doesNotMatch(told, /NaN|undefined|Infinity|₹-|(?:up to about|takes?|leaves?|in all|just|another) ₹0(?![\d,])|\b0 days\b/, `${who}: ${q}`);
    }
  }
});
test('their month is never called his', async () => {
  Object.assign(server, { mode: 'live', asked: [], replies: [says('आमचा महिना ठीक चालला आहे. किराणा ₹573 ने जास्त आहे.')] });
  ready('How is our month going?', [{ name: 'read', args: { topic: 'budgets' } }]);
  const { turn } = await watch((on, s) => agentFor({ talk: newTalk(), lang: 'mr-IN', ai: true, ledger: () => monthOf('family'), now: () => new Date(DEMO_NOW) })('आमचा महिना कसा चालला आहे?', on, s));
  assert.match(turn.say, /तुमचा महिना/); assert.doesNotMatch(turn.say, /आमच/);
});
