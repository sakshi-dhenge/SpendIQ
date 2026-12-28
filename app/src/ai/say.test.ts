import assert from 'node:assert/strict';
import { test } from 'node:test';
import { draw, type Look } from '../core/screen.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSpends } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import type { Lang, Spend } from '../core/types.ts';
import { newNames } from './names.ts';
import { briefFor } from './outbound.ts';
import { fill } from './say.ts';
import { spokenText } from './spoken.ts';

const NOW = new Date(DEMO_NOW);
const friend: Spend = { id: 'f', at: '2026-12-20T19:00:00', merchant: 'Fatima Demo', amount: 9000, categoryId: 'other', source: 'sms' };
const ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends, friend], skips: [], goal: seedGoal };
const names = newNames();
const brief = briefFor(ledger, [], NOW, names);
const ref = (who: string) => brief.places.find((p) => p.who === who)!;
const say = (sentence: string, lang: Lang = 'en-IN', look: Look = { as: 'split', of: { period: 'this_month' }, by: 'budget' }) => fill(sentence, { brief, drawn: draw(look, ledger, NOW), names, ledger, lang });

test('amounts are exact on the screen, and rounded and in words for the voice', () => {
  const swiggy = ref('Swiggy');
  assert.equal(swiggy.now, 1831);
  assert.deepEqual(say(`{${swiggy.ref}} took {${swiggy.ref}.now}, more than any other app.`), {
    text: 'Swiggy took ₹1,831, more than any other app.', aloud: 'Swiggy took about eighteen hundred rupees, more than any other app.',
  });
  assert.equal(say(`You spent about {${swiggy.ref}.now} there.`)?.aloud, 'You spent about eighteen hundred rupees there.');
  assert.match(say('{b1.left} is still left for food.')!.text, /^₹\d+ is still left for food\.$/);
});

test('a budget, a place and the goal have more to point at', () => {
  const swiggy = ref('Swiggy');
  assert.equal(say(`{${swiggy.ref}.times} orders from {${swiggy.ref}}, and {b1.spent} on food.`)?.text, `${swiggy.times} orders from Swiggy, and ₹${brief.budgets[0].spent.toLocaleString('en-IN')} on food.`);
  assert.equal(say('{goal} needs {goal.left} more.')?.text, `${seedGoal.name} needs ₹${(brief.goal!.target - brief.goal!.saved).toLocaleString('en-IN')} more.`);
  assert.equal(fill('{goal} is the one to save for.', { brief: { ...brief, goal: undefined }, names, ledger, lang: 'en-IN' }), undefined);
});

test('a word in a slot takes the form its ending needs', () => {
  const food: Look = { as: 'split', of: { period: 'this_month', names: ['Swiggy', 'Zomato', 'Uber'] }, by: 'budget' };
  assert.equal(say('सबसे ज़्यादा {top} पर गया।', 'hi-IN', food)?.text, 'सबसे ज़्यादा खाने पर गया।');
  assert.equal(say('सगळ्यात जास्त {top}वर गेले.', 'mr-IN', food)?.text, 'सगळ्यात जास्त खाण्यावर गेले.');
  assert.equal(say('सगळ्यात जास्त {top} साठी गेले.', 'mr-IN', food)?.text, 'सगळ्यात जास्त खाण्यासाठी गेले.');
  assert.equal(say('Most of it was {top}.', 'en-IN', food)?.text, 'Most of it was food.');
  const { ref: r } = ref('Swiggy');
  assert.equal(say(`{${r}}वर {${r}.now}ची भर पडली.`, 'mr-IN')?.text, 'Swiggy वर ₹1,831 ची भर पडली.');
  assert.equal(say(`{${r}}वर {${r}.now}ची भर पडली.`, 'mr-IN')?.aloud, 'Swiggy वर साधारण अठराशे रुपयांची भर पडली.');
  assert.equal(say(`{${r}} पर {${r}.now} से थोड़ा कम रखें।`, 'hi-IN')?.aloud, 'Swiggy पर क़रीब अठारह सौ रुपये से थोड़ा कम रखें।');
  // A group we have only one form for.
  assert.equal(say('सबसे ज़्यादा {top} पर गया।', 'hi-IN'), undefined);
});

test('a sentence with a number of its own, an unknown slot or a wrong claim is dropped', () => {
  for (const bad of ['You spent 500 of {total}.', 'You spent five hundred of {total}.', 'Half of {total} was food.', 'It doubled to {total}.', '{p99} got the most.', '{b1.limit} is the limit.', '{total', 'Nothing here.', '₹{total} went.', 'person_1 got {total}.', 'पाँच बार में {total} गए।', `${'so '.repeat(100)}{total}`]) assert.equal(say(bad), undefined, bad);
  const versus: Look = { as: 'versus', of: { period: 'this_month' }, than: 'last_month' };
  const d = draw(versus, ledger, NOW);
  assert.ok(d?.as === 'versus' && d.whole && d.slices[0].amount > d.slices[1].amount);
  assert.ok(say('That is {diff} more than by this day last month.', 'en-IN', versus));
  assert.equal(say('That is {diff} less than by this day last month.', 'en-IN', versus), undefined);
  // Without a whole month before this one, nothing is compared.
  const alone = briefFor({ ...ledger, spends: seedSpends }, [], NOW, newNames());
  assert.equal(fill(`{${alone.places[0].ref}.last} went there last month.`, { brief: alone, names, ledger, lang: 'en-IN' }), undefined);
});

test('the real name of a person comes back on the phone only', () => {
  const x = ref('payee_1').who === 'payee_1' ? ref('payee_1') : ref('person_1');
  assert.equal(say(`{${x.ref}} got the most, {${x.ref}.now}.`)?.text, 'Fatima Demo got the most, ₹9,000.');
});

test('a line for the voice has no digit left, or isn’t made', () => {
  assert.equal(spokenText('That leaves ₹840, 25% of it, till 31 December.', 'en-IN'), 'That leaves about eight hundred rupees, twenty-five percent of it, till thirty-one December.');
  assert.equal(spokenText('₹1,20,000 में 12 पेमेंट', 'hi-IN'), 'एक लाख बीस हज़ार रुपये में बारह पेमेंट');
  assert.equal(spokenText('It came to ₹1,000.', 'en-IN'), 'It came to one thousand rupees.');
  for (const odd of ['at 9:30 pm', 'Tata 1mg', '2,500 steps', '₹12.5k']) assert.equal(spokenText(odd, 'en-IN'), undefined, odd);
});
