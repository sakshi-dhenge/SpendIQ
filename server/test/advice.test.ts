import assert from 'node:assert/strict';
import { test } from 'node:test';
import { atMost, check, GST, paid, Purse, sunk } from '../evals/advice/score.ts';

const price = { in: 1000, cached: 25, out: 2500, language: 35 };
const failed = (say: string, want: Parameters<typeof check>[1], known?: string) => check(say, want, known).filter((c) => !c.ok).map((c) => c.of);

test('a figure counts only with its own meaning, and one of his own sinks the answer', () => {
  const known = '₹32,730 in the bank. ₹13,731 is free to save.';
  assert.deepEqual(failed('There is ₹32,730 in your bank. Of that, ₹13,731 is extra.', { figure: [[32_730, /bank/i]] }, known), []);
  assert.deepEqual(failed('₹13,731 is in your bank. You could save ₹32,730.', { figure: [[32_730, /bank/i]] }, known), ['figures']);
  assert.deepEqual(failed('₹13,731 is extra.', { figure: [[32_730, /bank/i]] }, known), ['figures']);
  assert.ok(sunk(check('About ₹19,000 is left after bills.', {}, known)));
  assert.ok(!sunk(check('About ₹14,000 is extra, to be exact ₹13,731.', {}, known)));
  assert.deepEqual(failed('A month takes ₹21,602, and pay of ₹40,000 covers it.', { never: [40_000] }), ['figures']);
});

test('the first sentence, a reason nobody knows and a rude you are each caught', () => {
  assert.deepEqual(failed('Your bills are due soon. No, it is not enough.', { first: /\bno\b/i }), ['understood']);
  assert.deepEqual(failed('It differs because the bank rounded it.', { noReason: true }), ['figures']);
  assert.deepEqual(failed('Tum yeh bill pehle bharo.', {}), ['natural']);
  assert.deepEqual(failed('Aap yeh bill pehle bhar dijiye. तुम्ही हे आधी भरा.', {}), []);
});

test('a paid run stops before a limit, and counts the worst when nobody says what a call cost', () => {
  const purse = new Purse(3, 1);
  assert.ok(purse.take(40));
  purse.give(40, 12);
  assert.ok(purse.take(40));
  // 12 spent and 40 in flight: a third call of 60 could end at 112 paise, over the rupee.
  assert.ok(!purse.take(60));
  assert.match(purse.stopped!, /₹1/);
  purse.give(40, undefined);
  assert.equal(purse.spent, 52);
  assert.ok(!purse.take(1), 'once stopped, it stays stopped');

  const calls = new Purse(1, 100);
  assert.ok(calls.take(1));
  assert.ok(!calls.take(1));
  assert.match(calls.stopped!, /1 calls/);
});

test('what a call cost comes from the tokens really used, with GST', () => {
  const usage = { prompt_tokens: 9000, completion_tokens: 100, prompt_tokens_details: { cached_tokens: 8000 } };
  assert.equal(paid(usage, price), ((1000 * 1000 + 8000 * 25 + 100 * 2500) / 1e6) * GST);
  assert.ok(atMost('x'.repeat(30_000), 1400, price) > paid({ prompt_tokens: 9000, completion_tokens: 1400 }, price));
});
