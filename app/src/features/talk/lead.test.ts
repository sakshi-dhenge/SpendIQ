import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leadOf } from './lead.ts';

const by = (say: string, more: object = {}) => leadOf({ by: 'phone', cards: [], ...more }, [{ text: say }]);

test('an amount leads alone only when the sentence begins with it and reads on without it', () => {
  assert.deepEqual([by('₹5,160 on food this month.').amount, by('₹5,160 on food this month.').spans[0].text], ['₹5,160', 'on food this month.']);
  assert.equal(by('₹5,160 खाने पर खर्च हुए।').spans[0].text, 'खाने पर खर्च हुए।');
  for (const say of ['You could keep ₹3,229 a month.', '₹500 of ₹840 is gone.', '₹2 lakh is the limit.', '₹500, if it waits.', 'Yes, it fits.']) assert.deepEqual([by(say).amount, by(say).spans[0].text], [undefined, say]);
});

test('an amount the AI said leads only when a card proves it', () => {
  assert.equal(by('₹5,160 on food.', { by: 'ai' }).amount, undefined);
  assert.deepEqual([by('₹5,160 on food.', { by: 'ai', links: { '₹5,160': 'c1' } }).amount, by('₹5,160 on food.', { by: 'ai', links: { '₹5,160': 'c1' } }).card], ['₹5,160', 'c1']);
});

test('it is green when it is kept and red when it is over', () => {
  const card = (a: object) => ({ cards: [{ is: 'answer', id: 'c1', a: { headline: '₹900 this month.', after: '', fraction: 0, tone: 'plain', text: '', ...a } }] });
  assert.equal(by('₹900 this month.', card({ tone: 'saved' })).tone, 'saved');
  assert.equal(by('₹900 this month.', card({ bar: [{ text: '₹900 over', size: 900, is: 'over' }] })).tone, 'over');
  assert.equal(by('₹900 this month.', card({})).tone, 'plain');
});
