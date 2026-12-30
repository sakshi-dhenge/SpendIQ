import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePurchase, readAmount, saidPrices } from './parse.ts';
import { routeQuestion, routesOffline } from './route.ts';

const cats = [{ id: 'food', name: 'Food' }, { id: 'shopping', name: 'Shopping' }, { id: 'groceries', name: 'Groceries' }, { id: 'travel', name: 'Travel' }];

test('being told about a price is never taken for something paid', () => {
  for (const x of ['रनिंग शूज 2,000 पेक्षा कमी झाले की सांग', 'रनिंग जूते 2000 से कम हों तो बताना', 'tell me when running shoes are under 2000']) assert.equal(routesOffline(x, cats)[0].kind, 'shop', x);
});

test('may I order this, with its price said, is about the budget and never a search for prices', () => {
  for (const x of ['Can I order pizza for ₹300?', 'क्या मैं ₹300 का पिज़्ज़ा मँगा सकता हूँ?', 'क्या मैं ₹300 का पिज़्ज़ा मंगा सकती हूँ?', 'मी ₹300 चा पिझ्झा मागवू शकतो का?', 'मी ₹300 चा पिझ्झा मागवू शकते का?']) {
    const [route] = routesOffline(x, cats);
    assert.deepEqual([route.kind, 'amount' in route && route.amount], ['plan', 300], x);
  }
});

test('amounts in digits, English, Hinglish, Hindi and Marathi', () => {
  const said: [string, number][] = [
    ['Biryani, 500 rupees', 500], ['shoes for ₹2,499', 2499], ['earphones 2k', 2000], ['Chicken biryani, five hundred rupees', 500],
    ['jacket one thousand five hundred', 1500], ['biryani paanch sau', 500], ['बिरयानी पाँच सौ रुपये', 500], ['शूज दोन हजार', 2000], ['two hundred and fifty', 250], ['just a burger', 0],
    ['Biryani, 500.', 500], ['Rs.500 biryani', 500], ['Rs. 1,250.50 shirt', 1251],
  ];
  for (const [text, want] of said) assert.equal(readAmount(text), want, text);
});

test('spoken prices use whole phrases, including Indian scales and half units', () => {
  const cases: [string, number][] = [
    ['paanch sau pachaas', 550], ['पाँच सौ पचास', 550], ['दोन हजार पाचशे', 2500], ['पाचशे', 500], ['५००', 500],
    ['dedh sau', 150], ['dhai hazaar', 2500], ['saadhe teen sau', 350], ['डेढ़ सौ', 150], ['ढाई लाख', 250000],
    ['साढ़े तीन हज़ार', 3500], ['दीड हजार', 1500], ['अडीचशे', 250], ['साडे तीनशे', 350], ['अडीच लाख', 250000],
    ['दोनशे पंचवीस', 225], ['एक कोटी दोन लाख', 10200000], ['one crore twenty five lakh', 12500000],
    ['इक्कीस', 21], ['अड़तीस', 38], ['छप्पन', 56], ['निन्यानवे', 99], ['पंचेचाळीस', 45], ['नव्याण्णव', 99],
    ['gyarah', 11], ['pachchees', 25], ['paintees', 35], ['chaalis', 40], ['sattar', 70], ['ninyanve', 99],
  ];
  for (const [text, want] of cases) assert.equal(readAmount(text), want, text);
  assert.equal(parsePurchase('चाय दोनशे रुपये', cats).item, 'चाय');
});

test('counts, competing prices and incomplete numbers do not become prices', () => {
  assert.equal(readAmount('2 burgers 300 rupees'), 300);
  assert.equal(readAmount('do pizza paanch sau'), 500);
  for (const text of ['2 burgers', 'do pizza', 'दोन चहा', 'saadhe teen', 'saadhe sau', 'sava teen sau',
    'paanch sau blah pachaas', 'two hundred and', '५०० ४००', '₹500 or ₹600', 'teen sau hazaar']) {
    assert.equal(readAmount(text), 0, text);
  }
});

test('a price is found inside an ordinary sentence', () => {
  const cases: [string, number][] = [
    ['I want to buy biryani for 500 on Zomato', 500], ['biryani paanch sau mein mil rahi hai', 500], ['बिरयानी पाँच सौ में मिल रही है', 500],
    ['जॅकेट दोन हजारला आहे', 2000], ['चार हजारांच्या आत शूज', 4000], ['चार हजारांपर्यंत शूज', 4000], ['बिर्याणी पाचशेला मिळते', 500], ['mujhe 500 wali biryani leni hai', 500], ['500 biryani', 500], ['biryani 500rs', 500],
    ['iPhone 15 for 70000', 70000], ['size 42 shoes 2500 rupees', 2500], ['kal 7 baje dinner 800', 800], ['half biryani 250', 250], ['biryani coke ke saath 300', 300],
    ['shirt 1200 with 200 off', 0], ['biryani for 500 and coke for 60', 0], ['order 2 biryani', 0], ['no food after 10pm', 0], ['रात 11 बजे के बाद', 0], ['last 15 days', 0], ['kal 10 baje dinner 800', 800],
  ];
  for (const [text, want] of cases) assert.equal(readAmount(text), want, text);
});

test('item and category are separated from the price', () => {
  assert.deepEqual(parsePurchase('Chicken biryani, five hundred rupees', cats), {
    heard: 'Chicken biryani, five hundred rupees', item: 'Chicken biryani', amount: 500, categoryId: 'food',
  });
  assert.equal(parsePurchase('running shoes 3000', cats).categoryId, 'shopping');
});

test('short words match whole, so chocolate is not an Ola ride', () => {
  const of = (t: string) => parsePurchase(t, cats, 'none').categoryId;
  assert.equal(of('chocolate 100'), 'food');
  assert.equal(of('ola to office 200'), 'travel');
  assert.equal(of('two eggs 20'), 'groceries');
  assert.equal(parsePurchase('Rs.500 biryani', cats).item, 'Biryani');
});

test('questions are routed, not answered', () => {
  assert.deepEqual(routeQuestion('How far is my Goa trip?', cats), { kind: 'goal' });
  assert.deepEqual(routeQuestion('What is left for food?', cats), { kind: 'category_left', categoryId: 'food' });
  assert.deepEqual(routeQuestion('Where did I spend the most?', cats), { kind: 'top_category' });
  assert.deepEqual(routeQuestion('What can I spend today?', cats), { kind: 'today' });
  assert.deepEqual(routeQuestion('Can I order dinner?', cats), { kind: 'category_left', categoryId: 'food' });
  assert.deepEqual(routeQuestion('What leaves my account next?', cats), { kind: 'next_debit' });
  assert.deepEqual(routeQuestion('Who won the match', cats), { kind: 'unknown' });
});

test('thousands and lakhs are read in every language, also typed in English letters', () => {
  for (const [said, n] of [['25 ಸಾವಿರ', 25_000], ['25 savira phone', 25_000], ['40 ஆயிரம் ரூபாய்', 40_000], ['30 వేల ఫోన్', 30_000], ['২৫ হাজার টাকা', 25_000], ['૧૨ હજાર', 12_000], ['5 ਹਜ਼ਾਰ', 5000], ['2 ലക്ഷം', 200_000], ['3 ହଜାର', 3000]] as const) assert.deepEqual(saidPrices(said), [n], said);
  assert.deepEqual(saidPrices('Velu ko 500 diye'), [500], 'a name before the amount is no thousand');
});
