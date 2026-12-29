import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newNames } from '../names.ts';
import { check } from './check.ts';
import { numbersOf } from './numbers.ts';

const known = numbersOf(['₹1,608: Rapido, 1 to 28 Dec, 9 payments. ₹15,404 in all, 45%. ₹2,15,384 after 36 months.', 'at 7.1%']);
const sources = [{ title: 'Rates', url: 'https://www.rbi.org.in/rates', site: 'rbi.org.in' }];
const read = (say: string, more = {}) => check({ say, show: [], ...more }, { known, sources, names: newNames() });
const good = (...all: string[]) => all.forEach((s) => assert.deepEqual(read(s).bad, [], s));
const wrong = (...all: string[]) => all.forEach((s) => assert.ok(read(s).bad.length, s));

test('an amount may be said as it is, in Devanagari, short, or honestly rounded, and a small count is free', () => {
  good('Rapido took ₹1,608 this month.', 'रैपिडो पर ₹१,६०८ गए।', 'That is about ₹1,600 for 9 rides.', 'क़रीब ₹15,000 खर्च हुए।', 'साधारण ₹15,000 गेले.', 'It comes to ₹2.15 lakh.', 'Around fifteen thousand rupees.',
    'Split it with 3 friends, over 2 weeks.', 'Section 80C covers it, at 7.1%.', 'You went on 28 December.', 'आप दोस्तों के साथ थे।');
});
test('a number from nowhere is caught however it is written, and so is a rounding that isn’t called one', () => {
  wrong('Rapido took ₹1,680.', 'रैपिडो पर ₹१,६८० गए।', 'You spent ₹1,600.', 'That is about ₹2,500.', 'It is two thousand five hundred rupees.', 'पाँच सौ रुपये बचेंगे।', 'It gives 9.5% a year.', 'That is 62% of it.');
  assert.match(read('It was ₹1,680 and ₹1,608.').bad[0], /^₹?1,680 is in no result/);
});
test('blame, an address nobody gave and an unfilled slot are caught, and stars, dashes and a minus are tidied away', () => {
  wrong('Allow ₹1,608 a day.', 'रोज़ ₹1,608', 'दररोज ₹1,608', 'That was careless.', 'यह फ़िज़ूलखर्ची है।', 'See https://example.com/x', 'It is {c1}.', '');
  good('See https://www.rbi.org.in/rates.');
  assert.equal(read('रैपिडो पर ₹१,६०८ गए।').say, 'रैपिडो पर ₹1,608 गए।');
  assert.equal(read('**Rapido** took -₹1,608 — more than most.').say, '**Rapido** took ₹1,608, more than most.');
  const long = read(Array.from({ length: 40 }, () => 'This is one more short sentence.').join(' '));
  assert.ok(long.say.split(/\s+/).length <= 130 && long.say.includes('\n\n') && long.say.endsWith('.'));
  assert.deepEqual(read('Fine.', { next: ['What about ₹777?', 'And last month?'] }).next, ['And last month?']);
});
test('a promise needs an action, in both current and older replies', () => {
  wrong('याद दिला दूँगा।', 'याद दिला दूँगी।', 'याद दिलाऊँगा।', 'याद दिलाऊंगी।', 'जोड़ दूंगा।', 'बता दूँगा जब समय आएगा।',
    'Yaad dila doonga.', 'Yaad dila dungi.', 'Yaad dilaunga.', 'Yaad dilaungi.', 'Set kar dunga.', 'Note kar doongi.',
    'ਯਾਦ ਕਰਵਾਵਾਂਗਾ।', 'ਯਾਦ ਕਰਵਾਊਂਗੀ।', 'ਯਾਦ ਕਰਵਾ ਦਿਆਂਗਾ।', 'ਯਾਦ ਕਰਵਾ ਦਿਆਂਗੀ।');
});
test('he never guesses whether they are a woman or a man, and still speaks of himself', () => {
  wrong('दर्ज करना चाहती हैं?', 'क्या आप ज़्यादा खर्च करती हैं?', 'क्या जोड़ना चाहते हैं?');
  assert.equal(check({ say: 'हाँ, इसे ले सकती हैं।', show: [] }, { known, sources, names: newNames(), lang: 'hi-IN' }).say, 'हाँ, इसे ले सकते हैं।');
  assert.equal(check({ say: 'शॉपिंगवर जास्त खर्च झाला।', show: [] }, { known, sources, names: newNames(), lang: 'mr-IN' }).say, 'शॉपिंगवर जास्त खर्च झाला.');
  good('चाहें तो जोड़ दूँ?', 'मैं देख रहा हूँ कि रैपिडो पर ₹1,608 गए।', 'छोटी आदतें बदल सकती हैं।');
});
test('what to ask next is never said twice, and a question they are asked stays', () => {
  const next = ['How much is in my bank?', 'What is left for food?'];
  assert.equal(read('Food is fine. How much is in my bank? What is left for food?', { next }).say, 'Food is fine.');
  assert.deepEqual(read('Food is fine.\n\nWhat went on cabs? What is due next?'), { say: 'Food is fine.', next: ['What went on cabs?', 'What is due next?'], bad: [] });
  assert.equal(read('Sell the bike. What does the loan cost a month?', { next }).say, 'Sell the bike. What does the loan cost a month?');
  assert.equal(read('What is your pay?').say, 'What is your pay?');
});
test('a blank left from an example, and a claim about everybody else, are never said', () => {
  wrong('You have ₹<in the bank> in the bank.', 'हर महीने ₹<extra> बच सकते हैं।', 'That is more than most people keep aside.', 'Aap zyadatar logon se behtar hain.');
  good('Rapido took more than most of the rest did.', 'एक आम महीने में ₹15,404 रोज़मर्रा का खर्च है।', 'About ₹1,608 daily spending.');
});
test('a message is ready only when one was written, and "the rest" may be what stays', () => {
  const ready = (say: string, is: boolean) => check({ say, show: [] }, { known, sources, names: newNames(), ready: is }).bad.length > 0;
  assert.deepEqual([ready('One tap on the card will send it to your cousin.', false), ready('One tap on the card will send it to your cousin.', true), ready('The message is ready.', false)], [true, false, true]);
  good('The rest is what stays for you.', 'After that, only the rest is left for the month.');
  wrong('The rest were larger ones, like rent.');
});
