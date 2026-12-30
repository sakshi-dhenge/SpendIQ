import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { BANK, ready, says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const ask = (heard: string, talk = newTalk()) => watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

test('a plan for a weekend keeps no money aside, and a dinner on a day still does', async () => {
  const kept = async (heard: string) => (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: false, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s))).turn.cards.some((c) => c.is === 'done' || (c.is === 'answer' && !!c.a.plan));
  for (const q of ['Plan my weekend under 1000', 'plan my day under 500', 'weekend ka plan banao 1000 me']) assert.equal(await kept(q), false, q);
  assert.equal(await kept('plan dinner 500 for saturday'), true);
});
test('an amount with its comma in the wrong place is written as India writes it', async () => {
  ready('How much is free to save, and what is in the bank?', [{ name: 'ahead', args: {} }, BANK]);
  server.replies = [says('**₹1,3731** is free, and the bank has ₹32730.')];
  assert.match((await ask('How much is free to save?')).turn.say, /₹13,731/);
});
