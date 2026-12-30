import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import type { World } from './context.ts';
import { calls, says, server, watch } from './pretend.ts';

const { agentFor, newTalk } = await import('./run.ts');
const { DEMO_NOW, seedCategories, seedGoal, seedOtherGoals, seedProfile, seedSkips, seedSpends, seedTold } = await import('../../core/seed.ts');
const { earlierSpends } = await import('../../core/seedEarlier.ts');
console.warn = () => {};

/** Answers to four people of the live demo: one with a pay, a student, one with three loans and a family. What is true stands, and what can't be done or isn't so is sent back. */

const salaried = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, otherGoals: seedOtherGoals, profile: seedProfile, told: seedTold, choices: {}, watches: [] } as unknown as World;
const monthOf = (who: string) => {
  if (who === 'salaried') return salaried;
  // The same month with less in the bank than what is due.
  if (who === 'tight') return { ...salaried, told: seedTold.map((t) => (t.kind === 'balance' ? { ...t, amount: 3100 } : t)) } as unknown as World;
  const file = JSON.parse(readFileSync(new URL(`../../../public/people/${who}.json`, import.meta.url), 'utf8')) as Record<string, string>;
  return { skips: [], wishes: [], otherGoals: [], told: [], watches: [], choices: {}, ...JSON.parse(file.spendiq).state } as unknown as World;
};
type Row = [who: string, heard: string, say: string, before?: string];
/** What the model was told to put right, without a word on the language or on a yes or no, which other tests hold. */
async function noted([who, heard, say, before]: Row, ...looks: Parameters<typeof calls>): Promise<string> {
  const talk = newTalk();
  const lang = /मला|पगार|महिन|मेट्रोला|का नाही|आठवडा |किराणा कमी|करू|वाढवू|कार्डचं/.test(heard) ? 'mr-IN' : /[\u0900-\u097f]/.test(heard) ? 'hi-IN' : 'en-IN';
  for (const q of [...(before ? [before] : []), heard]) {
    Object.assign(server, { mode: 'live', standIn: false, asked: [], searched: [], replies: q === heard ? [...(looks.length ? [calls(...looks)] : []), says(say), says(say), says(say)] : [says('Okay.'), says('Okay.'), says('Okay.')], found: [], shop: undefined });
    await watch((on, s) => agentFor({ talk, lang, ai: true, ledger: () => monthOf(who), now: () => new Date(DEMO_NOW) })(q, on, s));
  }
  assert.ok(server.asked.length, `${heard} went to the model`);
  const [note = ''] = server.asked.flatMap((x) => x.steps.flatMap((s) => s.results.filter((r) => r.id === 'answer').map((r) => r.text)));
  return note.slice(note.indexOf('".') + 2).split(' Answer their')[0].replace(/Say all of it, and next, again[^.]*\./, '').replace(/They asked yes or no[^.]*\.[^.]*\./, '').trim();
}

test('our own words for an amount never say more of it than its result does', async () => {
  for (const say of ['A usual month leaves ₹13,398 after your other EMI of ₹2,400.', '₹13,398 is spare after everything, in cash.']) assert.doesNotMatch(await noted(['salaried', 'Should I buy a 60,000 phone on EMI?', say]), /all the budgets/);
});
test('our own words for a change are never of another habit', async () => {
  assert.doesNotMatch(await noted(['family', 'How do we spend less?', 'Online shopping took ₹2,747. One order less from that keeps about ₹2,747 a month.']), /₹490/);
});

/** This week and the one before it, looked at together. */
const WEEKS_TRUE = [
  ['was it better than the week before?', 'This week you spent ₹2,520 in 11 payments, against ₹2,650 the week before. That is ₹130 less in all.'],
  ['was it better than the week before?', 'Yes. You spent ₹130 less than the week before: ₹2,520 against ₹2,650.'],
  ['pichhle hafte se behtar tha?', 'Haan. Is hafte ₹2,520 gaye, pichhle hafte ₹2,650. Yaani ₹130 kam.'],
  ['पिछले हफ्ते से बेहतर था?', 'हाँ। इस हफ्ते ₹2,520 खर्च हुए, पिछले हफ्ते ₹2,650। यानी ₹130 कम।'],
  ['was it better than the week before?', 'It was slightly better. This week you spent **₹2,520** in 11 payments, against **₹2,650** the week before. That is **₹130 less** in all.'],
  ['was it better than the week before?', 'You spent ₹2,650 last week and ₹2,520 this week.'],
  ['was it better than the week before?', 'Last week was ₹130 more.'],
];
const WEEKS_FALSE = [
  ['was it better than the week before?', 'This week you spent ₹2,520 in 11 payments, against ₹2,650 the week before. That is ₹130 more in all.'],
  ['was it better than the week before?', 'This week you spent ₹2,650, against ₹2,520 the week before.'],
  ['was it better than the week before?', 'This week you spent ₹2,520, against ₹2,650 the week before. That is ₹310 less in all.'],
  ['was it better than the week before?', 'You spent ₹2,520 last week and ₹2,650 this week.'],
  ['was it better than the week before?', 'You spent ₹130 more than the week before: ₹2,520 against ₹2,650.'],
  ['pichhle hafte se behtar tha?', 'Is hafte ₹2,650 gaye, pichhle hafte ₹2,520.'],
  ['pichhle hafte se behtar tha?', 'Is hafte ₹2,520 gaye, pichhle hafte ₹2,650. Yaani ₹130 zyada.'],
  ['पिछले हफ्ते से बेहतर था?', 'इस हफ्ते ₹2,650 खर्च हुए, पिछले हफ्ते ₹2,520।'],
];
test('each of two weeks keeps its own amount, and the difference its size and direction', async () => {
  const of = ([heard, say]: string[]) => noted(['salaried', heard, say, 'summarise my week'], ['look', { as: 'versus', period: 'this_week' }]);
  for (const row of WEEKS_TRUE) assert.equal(await of(row), '', row.join(' | '));
  for (const row of WEEKS_FALSE) assert.notEqual(await of(row), '', row.join(' | '));
});
