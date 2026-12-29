import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import { SAMPLE_NOW, people, sample } from './people.ts';
import type { World } from './context.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { meaning } = await import('./switch.ts');
const { spokenOf } = await import('./run.ts');
const { spokenText } = await import('../spoken.ts');

beforeEach(() => { meaning.handles = true; Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined, lead: undefined, voiced: [] }); console.warn = () => {}; });
const ask = async (heard: string, l: World = sample, now = SAMPLE_NOW) => (await watch((on, s) => agentFor({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => now })(heard, on, s))).turn;
const below = { ...sample, told: [{ kind: 'balance', account: 'Demo Bank', at: '2026-12-26T09:00:00', amount: -24_500 }] } as unknown as World;

test('the model writes around the figures, and the phone writes them', async () => {
  server.replies = [says('{food.left}. Cook at home till Thursday and you are fine.')];
  const turn = await ask('how much is left in food?');
  assert.match(server.asked[0].steps[0].results[0].text, /^Handles: .*\{food\.left\} ₹840 is left in Food/);
  assert.match(turn.say, /^(?:₹840 is left in Food|You have ₹840 left in Food)\. Cook at home/);
  assert.equal(turn.by, 'ai');
});
test('an amount of theirs that it writes itself, or a handle that isn’t there, is sent back with the right one', async () => {
  server.replies = [says('₹840 is left in Food.'), says('{food.left}.')];
  assert.match((await ask('how much is left in food?')).say, /₹840/);
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /Write \{food\.left\} instead of ₹840/);
  server.asked = []; server.replies = [says('{food.spare}.'), says('{food.spare}. Cook at home till the month ends.')];
  const turn = await ask('how much is left in food?');
  assert.match(server.asked[1].steps.at(-1)!.results[0].text, /no handle \{food\.spare\}/);
  assert.doesNotMatch(turn.say, /[{}]/);
  assert.match(turn.say, /₹840/);
});
test('a bank below zero can’t be told as money through a handle', async () => {
  const key = '{bank.demo_bank.now}';
  for (const [heard, has] of [['how much is in my bank?', /below zero|overdrawn/], ['bank mein kitna hai?', /minus|neeche/], ['बैंक में कितने पैसे हैं?', /माइनस|नीचे/], ['बँकेत किती पैसे आहेत?', /मायनस|खाली/]] as const) {
    server.replies = [says(key), says(key)];
    const { say } = await ask(heard, below);
    assert.match(say, has, say);
    assert.match(say, /₹24,500/);
  }
});
test('a plan has its main figure as a handle, in the way they write', async () => {
  for (const [heard, has] of [['make a plan for next month', /^₹20,542 stays next month with this plan\./], ['agle mahine ka plan bana do', /^Is plan se agle mahine ₹20,542 bachenge\./], ['अगले महीने का प्लान बना दो', /^इस प्लान से अगले महीने ₹20,542 बचेंगे\./], ['पुढच्या महिन्याचा प्लॅन बनव', /^या प्लॅनने पुढच्या महिन्यात ₹20,542 उरतील\./]] as const) {
    server.asked = []; server.replies = [says('{plan.stays}. {pay}.')];
    const { say, by } = await ask(heard);
    assert.match(server.asked[0].steps[0].results[0].text, /^Handles: \{plan\.stays\}/);
    assert.match(say, has);
    assert.match(say, /₹40,000/);
    assert.equal(by, 'ai', heard);
  }
});
test('no person’s name leaves the phone in a handle', async () => {
  const { l, now } = people.find((p) => p.who === 'family')!;
  for (const heard of ['what bills are coming?', 'how much is left?', 'how much did I pay for rent?']) { server.replies = [says('Fine.')]; await ask(heard, l, now); }
  const sent = JSON.stringify(server.asked);
  assert.match(sent, /Handles: /);
  assert.doesNotMatch(sent, /sunita|savitri|mahesh/i);
});
test('spoken, a plan keeps its steps, and what has to be paid is said to the rupee', async () => {
  meaning.handles = false;
  const say = 'Pay these in this order:\n- SBI Card: ₹6,320\n- Bajaj Finance: ₹2,400\nThen save what is left.';
  assert.match(spokenOf({ say, cards: [], lang: 'en-IN' } as never), /SBI Card: ₹6,320; Bajaj Finance: ₹2,400/);
  assert.match(spokenText('Your card bill is ₹6,320.', 'en-IN')!, /six thousand three hundred (?:and )?twenty rupees/);
  assert.match(spokenText('The minimum due is ₹320.', 'en-IN')!, /three hundred (?:and )?twenty rupees/);
  assert.match(spokenText('कार्ड का बिल ₹6,320 है।', 'hi-IN')!, /तीन सौ बीस/);
  assert.match(spokenText('किमान रक्कम ₹320 आहे.', 'mr-IN')!, /तीनशे वीस/);
  for (const s of ['Your card bill is ₹6,320.', 'The minimum due is ₹320.']) assert.doesNotMatch(spokenText(s, 'en-IN')!, /about/);
});
