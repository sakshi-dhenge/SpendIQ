import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { emptyBook, tell } from '../../core/about.ts';
import { withSample } from '../../core/aboutSample.ts';
import { moneyNow } from '../../core/moneyNow.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } from '../../core/seed.ts';
import { earlierSpends } from '../../core/seedEarlier.ts';
import type { World } from './context.ts';
import { says, server, watch } from './pretend.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { useAbout } = await import('../../state/about.ts');
const { useStore } = await import('../../state/store.ts');
const now = new Date(DEMO_NOW);

function person(id: string): World {
  const file = id === 'first' ? undefined : JSON.parse(readFileSync(new URL('../../../public/people/' + id + '.json', import.meta.url), 'utf8'));
  const data = file ? JSON.parse(file.spendiq).state : {
    categories: seedCategories, goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile,
    skips: seedSkips, spends: [...earlierSpends, ...seedSpends], told: seedTold, choices: {},
  };
  useAbout.setState(file ? JSON.parse(file['spendiq-about']).state : withSample({ book: emptyBook, verdicts: [] }, 'en-IN'));
  return { ...useStore.getState(), ...data, ready: true, demo: true, watches: [] };
}

/** Check the phone's answer and the first result the model receives from the same conversation. */
async function check(l: World, questions: string[], want: RegExp, goal?: string) {
  for (const ai of [false, true]) {
    server.mode = ai ? 'live' : 'mock';
    const ask = agentFor({ talk: newTalk(), lang: 'en-IN', ai, ledger: () => l, now: () => now });
    let result = '';
    for (const q of questions) {
      server.asked = [];
      server.replies = [says('Okay.')];
      const { turn } = await watch((on, signal) => ask(q, on, signal));
      result = ai ? server.asked[0]?.steps[0]?.results[0]?.text : turn.say;
    }
    assert.match(result, want, questions.join(' > '));
    if (ai && goal) {
      assert.deepEqual(server.asked[0].steps[0].calls[0].args, { of: 'goal' });
      assert.equal(server.asked[0].brief.goal?.name, goal);
    }
  }
}

test('a goal by name or kind wins over the last question without changing the selected wallet', async () => {
  const l = person('first');
  await check(l, ['How much have I saved for Goa?', 'How much have I saved for emergencies?'], /₹9,000.*₹50,000.*Emergency money/, 'Emergency money');
  await check(l, ['Emergency money'], /₹9,000.*₹50,000/, 'Emergency money');
  await check(l, ['How are my goals?'], /Goa trip.*₹9,250.*Emergency money.*₹9,000/s);
  assert.equal(l.goal.name, 'Goa trip');
  await check(person('family'), ['School fees'], /₹10,799.*₹24,000/, 'School fees');
  await check(person('student'), ['Headphones'], /₹1,040.*₹6,000/, 'Headphones');
  await check(person('emis'), ['How much have I saved for emergencies?'], /₹600.*₹4,000/, 'Emergency money');
});

test('confirmed rent keeps its day and stays distinct from a debit', async () => {
  const l = person('first');
  await check(l, ['How much is my rent?'], /₹12,000.*3rd.*haven’t seen/);
  useAbout.setState(({ book }) => ({ book: tell(book, [{ key: 'bill', subject: 'rent', value: { amount: 15000, day: 3 } }], 'chose', now) }));
  await check(l, ['How much is my rent?'], /₹15,000.*3rd.*haven’t seen/);
  assert.equal(moneyNow({ ...l, told: l.told! }, now, l.choices).free?.free, 13731);
  for (const [id, rent] of [['student', '6,500'], ['emis', '9,500'], ['family', '15,500']]) {
    await check(person(id), ['How much is my rent?'], new RegExp(rent + '.*I saw a payment'));
  }
});

test('next payday uses the pay history, not the amount that is free', async () => {
  for (const id of ['first', 'student', 'emis', 'family']) {
    await check(person(id), ['What is my next payday?'], id === 'student' ? /2 January/ : /1 January/);
  }
  await check(person('first'), ['When is my next payday?'], /1 January/);
});
