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

test('asked for the sum he writes it out, and asked what to do he gives something to do', () => {
  const bare = 'The **₹13,731** stands. It is what is in the bank, less what is owed and what the budgets still need.';
  assert.equal(couldBeBetter(bare, "That can't be right. Show me the sum.").length, 1);
  assert.equal(couldBeBetter('₹32,730 in the bank, less ₹8,460 on cards, ₹299 of bills and ₹4,190 for the budgets.', 'Show me the sum').length, 0);
  assert.equal(couldBeBetter('No sum was made here.', 'Show me the sum').length, 0);
  const facts = 'You have **₹840 left** in Food this month, after **₹5,160** spent so far. That is 7 extra orders, not higher prices.';
  assert.equal(couldBeBetter(facts, 'And what do I do about it?').length, 1);
  assert.equal(couldBeBetter('One fewer order a week. Start this Friday.', 'And what do I do about it?').length, 0);
  assert.equal(couldBeBetter('खाने में ₹840 बचे हैं, इसलिए यह महीने में सबसे कम है।', 'तो क्या करूँ?').length, 1);
  assert.equal(couldBeBetter('हफ़्ते में एक ऑर्डर कम कीजिए।', 'तो क्या करूँ?').length, 0);
  assert.equal(couldBeBetter('आठवड्यात एक ऑर्डर कमी करा.', 'मग मी काय करू?').length, 0);
});

test('what is still being read may be said twice, because nothing new is known', () => {
  const say = 'Bank ka balance abhi padha ja raha hai, isliye exact amount nahi pata. Kuch der baad phir se check kijiye.';
  assert.deepEqual(couldBeBetter(say, 'toh card ka bill bhar sakta hoon ya nahi?', { heard: 'bank mein kitna hai?', say }), []);
});

test('a yes said in the words of the result is a yes, and the other way round is not', () => {
  const told = 'Say first: yes, more at weekends. Weekends took ₹12,850 of ₹30,039 in the last 8 weeks.';
  const heard = 'I spend too much on weekends, help me';
  for (const say of ['More at weekends. That is 43% of the spending in 29% of the days.', 'Weekend par zyada jaata hai.', 'वीकेंड पर ज़्यादा जाता है।', 'वीकेंडला जास्त खर्च होतो.']) assert.deepEqual(couldBeBetter(say, heard, undefined, told), [], say);
  for (const say of ['Less at weekends. That is 43% of the spending in 29% of the days.', 'That is 43% of the spending in 29% of the days.', 'Weekdays take more than weekends.', 'Weekend par kam jaata hai, weekday par zyada.', 'वीकेंड पर कम जाता है।', 'वीकेंडला कमी खर्च होतो.']) assert.equal(couldBeBetter(say, heard, undefined, told).length, 1, say);
});

test('what to change is a thing to do, and what costs the most alone is not', () => {
  assert.deepEqual(couldBeBetter('The main thing to change is food orders: ₹2,731 this month in 10 orders.', 'And what do I do about it?'), []);
  assert.deepEqual(couldBeBetter('One fewer order a week keeps about ₹1,040 a month.', 'And what do I do about it?'), []);
  assert.equal(couldBeBetter('Food orders are the largest: ₹2,731 this month in 10 orders.', 'And what do I do about it?').length, 1);
});
