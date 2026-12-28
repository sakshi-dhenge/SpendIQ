import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { says, server, watch } from './pretend.ts';
import type { World } from './context.ts';
import type { AgentCtx } from './run.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { argsProblem } = await import('./tools.ts');
const { whatIfIn } = await import('./whatIf.ts');
const { keptWith, outcomeOf } = await import('../../core/whatIf.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedSpends } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
const { rupees } = await import('../../core/format.ts');

const NOW = new Date(DEMO_NOW);
const plan = (id: string, at: string) => ({ id, at, merchant: 'Netflix', amount: 649, categoryId: 'other', source: 'sms' as const });
const l = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends, plan('n1', '2026-10-05T09:00:00'), plan('n2', '2026-11-05T09:00:00'), plan('n3', '2026-12-05T09:00:00')], skips: [], wishes: [], goal: seedGoal, profile: { lang: 'en-IN' }, watches: [] } as unknown as World;
const ctxOf = (more: Partial<AgentCtx> = {}): AgentCtx => ({ talk: newTalk(), lang: 'en-IN', ai: true, ledger: () => l, now: () => NOW, ...more });
const ask = (heard: string, ctx = ctxOf()) => watch((on, s) => agentFor(ctx)(heard, on, s));
const whatIfOn = (turn: Awaited<ReturnType<typeof ask>>['turn']) => turn.cards.flatMap((c) => (c.is === 'answer' && c.a.whatIf ? [c.a.whatIf.is] : []))[0];

beforeEach(() => { Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: [], found: [], shop: undefined }); console.warn = () => {}; });

test('a what-if is read in English, Hinglish, Hindi and Marathi, and nothing else is', () => {
  const read = (heard: string) => whatIfIn(heard, l);
  for (const heard of ['What if I order half as much?', 'Agar main aadha order karun to?', 'अगर मैं आधे ऑर्डर करूँ तो?', 'जर मी निम्म्या ऑर्डर केल्या तर?']) {
    const a = read(heard);
    assert.ok(a?.keep === 'half' && a.names?.length, heard);
  }
  for (const heard of ['If I stop Netflix, how soon is Goa?', 'Netflix band kar du to Goa kab?', 'Netflix बंद कर दूँ तो Goa कब?', 'Netflix बंद केलं तर Goa कधी?']) assert.deepEqual(read(heard), { keep: 'none', names: ['Netflix'] }, heard);
  for (const heard of ['What if I had skipped Swiggy this month?', 'if I didn’t order from Swiggy', 'What if I ordered nothing from Swiggy, without Swiggy?', 'agar Swiggy na mangaya hota', 'agar Swiggy se nahi mangata to?', 'स्विगी से नहीं मँगाता तो?', 'स्विगी नसतं मागवलं तर?']) assert.deepEqual(read(heard), { keep: 'none', names: ['Swiggy'] }, heard);
  for (const heard of ['What if I take 3 fewer cabs a month?', 'What if I take three fewer cabs a month?', 'agar 3 cab kam lu to?', 'जर मी 3 कॅब कमी घेतल्या तर?']) assert.deepEqual(read(heard), { fewer: 3, names: ['cabs'] }, heard);
  for (const heard of ['If I save 2,000 more a month, when do I get there?', 'agar har mahine 2000 aur bachau to kab?', 'अगर हर महीने 2000 और बचाऊँ तो?', 'जर दर महिन्याला 2000 जास्त वाचवले तर?']) assert.deepEqual(read(heard), { amount: 2000 }, heard);
  for (const heard of ['How much did I spend on food?', 'If I buy shoes for 3000 will I be okay?', 'Can I stop Netflix?', 'Half of my salary goes where?', 'What if it rains?', 'खाने पर कितना गया?', 'If I don’t have enough for food, what then?', 'अगर खाने के पैसे नहीं बचे तो?']) assert.equal(read(heard), undefined, heard);
});

test('the tool takes one change about something, and only what_if takes those fields', () => {
  const base = { what: 'what_if', title: 'Kept a month', unit: 'rupees' };
  assert.equal(argsProblem('work_out', { ...base, names: ['Swiggy'], keep: 'half' }), undefined);
  assert.equal(argsProblem('work_out', { ...base, budget: 'food', fewer: 2 }), undefined);
  assert.equal(argsProblem('work_out', { ...base, amount: 2000 }), undefined);
  assert.ok(argsProblem('work_out', { ...base, names: ['Swiggy'] }));
  assert.ok(argsProblem('work_out', { ...base, names: ['Swiggy'], keep: 'half', fewer: 2 }));
  assert.ok(argsProblem('work_out', { ...base, keep: 'none' }));
  assert.ok(argsProblem('work_out', { what: 'sum', sum: '{c1}/4', title: 'Each share', unit: 'rupees', keep: 'half' }));
});

test('with nobody to ask, the phone answers with its own sum, its card, and the day the goal moves to', async () => {
  for (const [heard, lang] of [['What if I order half as much?', 'en-IN'], ['अगर मैं आधे ऑर्डर करूँ तो?', 'hi-IN'], ['जर मी निम्म्या ऑर्डर केल्या तर?', 'mr-IN']] as const) {
    const { turn } = await ask(heard, ctxOf({ ai: false, lang }));
    const w = whatIfOn(turn)!;
    assert.ok(w, heard);
    assert.deepEqual([turn.by, server.asked.length], ['phone', 0], heard);
    assert.ok(w.keeps > 0 && turn.say.includes(`**${rupees(w.keeps)}**`), `${heard}: ${turn.say}`);
    assert.equal(keptWith(w, w.out), w.keeps);
    const goal = outcomeOf(w, w.keeps).goal!;
    assert.ok(goal.sooner >= 1 && turn.say.includes(String(goal.on.getDate())), turn.say);
    if (lang !== 'en-IN') assert.match(turn.say, /[\u0900-\u097F]/);
  }
});

test('she gets the sum before she is asked, needs one round, and its card stays whatever she shows', async () => {
  server.replies = [says('Ordering half as much keeps a good bit every month.', [])];
  const { turn } = await ask('What if I order half as much?');
  const w = whatIfOn(turn)!;
  const first = server.asked[0].steps[0];
  assert.deepEqual([server.asked.length, turn.by, first.calls[0].name, (first.calls[0].args as { what: string }).what], [1, 'ai', 'work_out', 'what_if']);
  assert.ok(w, 'the card is there though she showed nothing');
  const goal = outcomeOf(w, w.keeps).goal!;
  assert.match(first.results[0].text, new RegExp(`^${rupees(w.keeps).replace('₹', '₹')} kept a month`));
  assert.ok(first.results[0].text.includes(`${goal.sooner} days sooner`), first.results[0].text);
});

test('money put by with no habit named is worked out the same way, from the amount they said', async () => {
  const { turn } = await ask('If I save 2,000 more a month, when do I get there?', ctxOf({ ai: false }));
  const w = whatIfOn(turn)!;
  assert.deepEqual([w.keeps, w.payments.length], [2000, 0]);
  assert.match(turn.say, /^\*\*₹2,000\*\* more a month brings /);
});
