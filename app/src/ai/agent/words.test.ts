import assert from 'node:assert/strict';
import { test } from 'node:test';
import { blocksOf, rowOf, tidy } from './words.ts';

const row = (line: string) => rowOf(blocksOf(line)[0]);

test('a line of a list with a name and an amount is a row, however the model wrote it', () => {
  assert.deepEqual(row('- **One online order**: about ₹1,210 a month, the largest of them.'), { name: 'One online order', amount: 'about ₹1,210', per: 'a month', note: 'The largest of them' });
  assert.deepEqual(row('- **Two fewer meals out**, ₹430.'), { name: 'Two fewer meals out', amount: '₹430' });
  assert.deepEqual(row('- Food: ₹6,800'), { name: 'Food', amount: '₹6,800' });
  assert.deepEqual(row('- **बाहर खाना, दो बार कम**: करीब ₹430 हर महीने'), { name: 'बाहर खाना, दो बार कम', amount: 'करीब ₹430', per: 'हर महीने' });
  assert.deepEqual(row('- **Rent**: due on 1 January'), { name: 'Rent', note: 'Due on 1 January' });
});

test('words that hold no name of their own stay words', () => {
  for (const line of ['- **₹500** goes to Goa', '- just a few words', 'Food: ₹6,800']) assert.equal(row(line), undefined, line);
});

test('a new line that the model wrote as a letter is a new line', () => {
  assert.equal(tidy('नंतर करता येईल.  n n- **बिल**: ₹6,320  n- EMI: ₹2,400  n nआज कार्ड'), 'नंतर करता येईल.\n- **बिल**: ₹6,320\n- EMI: ₹2,400\n\nआज कार्ड');
  assert.equal(tidy('Pay it.\\n\\n- Card'), 'Pay it.\n\n- Card');
  assert.equal(tidy('Milk n bread, and rock n roll'), 'Milk n bread, and rock n roll');
});
