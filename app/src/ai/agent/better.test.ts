import assert from 'node:assert/strict';
import { test } from 'node:test';
import { couldBeBetter, repeats } from './better.ts';

const last = { heard: 'Why is my spending higher this month?', say: 'Your spending is ₹339 less so far, not higher.\n\nEating out is ₹879 more, and that is the main change.' };

test('the last answer said again to another question is worth one more try', () => {
  assert.equal(repeats(last.say, last, 'Why?'), true);
  assert.equal(repeats(`${last.say} Start with one order fewer.`, last, 'And what do I do?'), true);
  assert.equal(repeats('You ate out 10 times, and only 3 times in November. Weekends made most of it.', last, 'Why?'), false);
  assert.equal(repeats(last.say, last, 'say that again please'), false);
  assert.equal(repeats(last.say, last, 'why is my spending higher this month'), false);
  assert.equal(repeats(last.say, undefined, 'Why?'), false);
});

test('a warning of fraud has the number to call', () => {
  assert.equal(couldBeBetter('Do not share the OTP. Hang up now.', 'somebody wants my OTP for KYC').length, 1);
  assert.equal(couldBeBetter('This is a fraud. If a code was given, call 1930 at once.', 'somebody wants my OTP for KYC').length, 0);
  assert.equal(couldBeBetter('₹840 is left in Food.', 'Food left?').length, 0);
});
