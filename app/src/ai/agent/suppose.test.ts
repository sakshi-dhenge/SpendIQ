import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { supposesNoPay } = await import('./suppose.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');

const l = { spends: [...seedSpends, ...earlierSpends], told: seedTold, skips: seedSkips, categories: seedCategories, goal: seedGoal, profile: seedProfile, wishes: [] } as unknown as World;
beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

test('a month without pay is supposed only when they say so', () => {
  for (const x of ['agar agle mahine maine kuch nahi kamaya toh kya mera kharcha nikal payega?', 'If I lose my job in January, how long will my money last?', 'what if I get no salary next month', 'अगर अगले महीने सैलरी नहीं आई तो?', 'पुढच्या महिन्यात पगार आला नाही तर?']) assert.equal(supposesNoPay(x), true, x);
  for (const x of ['meri salary month end tak nahi bachti', 'When does my salary come?', 'How much is left in Food?', 'my salary is 40000']) assert.equal(supposesNoPay(x), false, x);
});

test('it is looked up at once, holds for what goes on from it, and ends when pay is spoken of again', async () => {
  const talk = newTalk();
  const ask = async (heard: string) => {
    server.asked = [];
    server.replies = [says('Spend only on food, rent and bills first.')];
    await watch((on, s) => agentFor({ talk, lang: 'en-IN', ai: true, ledger: () => l, now: () => new Date(DEMO_NOW) })(heard, on, s));
    const r = server.asked[0];
    return { text: r.steps.flatMap((s) => s.results.map((x) => x.text)).join('\n'), knows: r.brief.knows.join(' ') };
  };
  const first = await ask('What if I earn nothing next month?');
  assert.match(first.text, /no pay at all[\s\S]*lasts? without pay/);
  assert.match(first.knows, /no pay comes next month/);
  const then = await ask('So how do I fill that gap?');
  assert.match(then.text, /no pay at all/);
  assert.doesNotMatch(then.text, /stays over in January/);
  const over = await ask('My salary does come on the 1st. Make a plan for next month');
  assert.doesNotMatch(over.text + over.knows, /no pay/);
});
