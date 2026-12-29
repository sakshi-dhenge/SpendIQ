import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string, ai = true, talk = newTalk()) => watch((on, s) => agentFor({ talk, lang: 'en-IN', ai, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
const given = () => server.asked[0].steps.flatMap((s) => s.results.map((r) => r.text)).join('\n');
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

const RIGHT: [string, RegExp, string][] = [
  ['Tell me something about my spending that I don\'t know', /22 of the 50 payments this month were under ₹200, and together they took ₹2,291/, '22 of your 50 payments this month were under ₹200, and together they took **₹2,291**. Each one is too small to notice.'],
  ['When do I usually spend the most?', /Say first: Sundays, and the evening\. Sundays took ₹6,900 of ₹26,540 in the last 8 weeks, 26%, without the single large purchases/, 'Sundays, and the evening. Sundays took **₹6,900** in the last 8 weeks, 26% of it all.'],
  ['Explain my month to me like I am five', /small story.*₹40,000 comes in as pay.*₹14,260 was spent so far.*₹13,731 is really free/s, 'Your pay is ₹40,000. So far ₹14,260 has gone out, the most on food. **₹13,731** is still really free, so it is a good month.'],
  ['How can I become better with money?', /1\. put a fixed sum aside.*2\. loosen one habit.*3\. on payday, move ₹6,630 for Goa trip/s, 'Three things.\n\n- Put a fixed sum aside on payday, until three months are there.\n- One fewer food order a week. It keeps about ₹1,040 a month.\n- On payday, move **₹6,630** for the Goa trip first.'],
  ['Why can\'t I save any money?', /they can, and the money is there\. A usual month leaves ₹18,398.*move ₹6,630 away on payday/s, 'You can, and the money is there. A usual month leaves **₹18,398**, but it stays in the account you spend from. Move ₹6,630 away on payday, before anything else.'],
  ['Tell me something nice about my money', /ones? with its figure|best of these with its figure/, 'Your EMIs take only ₹2,400 a month, 6% of your pay. A usual month leaves **₹18,398**, and that is a strong place to be in.'],
];
for (const [q, has, answer] of RIGHT) test(`${q} is worked out, and a right answer stands`, async () => {
  server.replies = [says(answer), says('X')];
  const { turn } = await ask(q);
  assert.match(given(), has);
  assert.equal(turn.say.replace(/\s+/g, ' '), answer.replace(/\s+/g, ' '), JSON.stringify(server.asked.at(-1)?.steps.at(-1)?.results.at(-1)?.text));
});
test('they correct what is in the bank, and it is worked out again with theirs', async () => {
  const talk = newTalk();
  server.replies = [says('You have **₹32,730** in the bank.')];
  await ask('What do I have in the bank and what is due?', true, talk);
  server.asked = []; server.replies = [says('Thank you.')];
  await ask('That is wrong, I have 20000', true, talk);
  assert.match(given(), /20,000/);
});
