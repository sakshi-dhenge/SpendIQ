import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePurchase, readAmount, routeQuestion } from './parse.ts';

const cats = [{ id: 'food', name: 'Food' }, { id: 'shopping', name: 'Shopping' }, { id: 'groceries', name: 'Groceries' }, { id: 'travel', name: 'Travel' }];

test('amounts in digits, English, Hinglish, Hindi and Marathi', () => {
  const said: [string, number][] = [
    ['Biryani, 500 rupees', 500], ['shoes for ₹2,499', 2499], ['earphones 2k', 2000], ['Chicken biryani, five hundred rupees', 500],
    ['jacket one thousand five hundred', 1500], ['biryani paanch sau', 500], ['बिरयानी पाँच सौ रुपये', 500], ['शूज दोन हजार', 2000], ['two hundred and fifty', 250], ['just a burger', 0],
    ['Biryani, 500.', 500], ['Rs.500 biryani', 500], ['Rs. 1,250.50 shirt', 1251],
  ];
  for (const [text, want] of said) assert.equal(readAmount(text), want, text);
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
