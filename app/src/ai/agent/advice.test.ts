import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string, talk = newTalk()) => watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

test('"can I eat out tonight?" is answered by the phone from Food', async () => {
  for (const q of ['Can I eat out tonight?', 'kya main aaj bahar kha sakta hoon?']) {
    const { turn } = await ask(q);
    assert.deepEqual([turn.by, server.asked.length], ['phone', 0], q);
    assert.match(turn.say, /840/, q);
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
