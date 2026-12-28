import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newNames } from '../names.ts';
import { check } from './check.ts';
import { numbersOf } from './numbers.ts';

const known = numbersOf(['₹1,608: Rapido, 1 to 28 Dec, 9 payments. ₹15,404 in all, 45%. ₹2,15,384 after 36 months.', 'at 7.1%']);
const sources = [{ title: 'Rates', url: 'https://www.rbi.org.in/rates', site: 'rbi.org.in' }];
const read = (say: string, more = {}) => check({ say, show: [], ...more }, { known, sources, names: newNames(), beside: false });
const good = (...all: string[]) => all.forEach((s) => assert.deepEqual(read(s).bad, [], s));
const wrong = (...all: string[]) => all.forEach((s) => assert.ok(read(s).bad.length, s));

test('an amount may be said as it is, in Devanagari, short, or honestly rounded, and a small count is free', () => {
  good('Rapido took ₹1,608 this month.', 'रैपिडो पर ₹१,६०८ गए।', 'That is about ₹1,600 for 9 rides.', 'क़रीब ₹15,000 खर्च हुए।', 'साधारण ₹15,000 गेले.', 'It comes to ₹2.15 lakh.', 'Around fifteen thousand rupees.',
    'Split it with 3 friends, over 2 weeks.', 'Section 80C covers it, at 7.1%.', 'You went on 28 December.', 'आप दोस्तों के साथ थे।');
});
test('a number from nowhere is caught however it is written, and so is a rounding that isn’t called one', () => {
  wrong('Rapido took ₹1,680.', 'रैपिडो पर ₹१,६८० गए।', 'You spent ₹1,600.', 'That is about ₹2,500.', 'It is two thousand five hundred rupees.', 'पाँच सौ रुपये बचेंगे।', 'It gives 9.5% a year.', 'That is 62% of it.');
  assert.ok(read('Fine.', { points: ['Swiggy: ₹999'] }).bad.length);
  assert.match(read('It was ₹1,680 and ₹1,608.').bad[0], /^₹?1,680 is in no result/);
});
test('blame, an address nobody gave and an unfilled slot are caught, and stars, dashes and a minus are tidied away', () => {
  wrong('Allow ₹1,608 a day.', 'रोज़ ₹1,608', 'दररोज ₹1,608', 'That was careless.', 'यह फ़िज़ूलखर्ची है।', 'See https://example.com/x', 'It is {c1}.', '');
  good('See https://www.rbi.org.in/rates.');
  assert.equal(read('रैपिडो पर ₹१,६०८ गए।').say, 'रैपिडो पर ₹1,608 गए।');
  assert.equal(read('**Rapido** took -₹1,608 — more than most.').say, 'Rapido took ₹1,608, more than most.');
  const long = read(Array.from({ length: 20 }, () => 'This is one more short sentence.').join(' '));
  assert.ok(long.say.split(' ').length <= 80 && long.say.endsWith('.'));
  assert.deepEqual(read('Fine.', { next: ['What about ₹777?', 'And last month?'] }).next, ['And last month?']);
});
