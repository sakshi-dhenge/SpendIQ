import assert from 'node:assert/strict';
import { test } from 'node:test';
import { leadOf } from '../features/talk/look.ts';
import { checkScreen } from '../services/screenRead.ts';
import { pictureOf } from './marks.ts';
import { draw, type Look } from './screen.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedSpends } from './seed.ts';
import { blocksIn, folded, maySum, workOut } from './sum.ts';

const now = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: seedSpends, skips: [], goal: seedGoal };
const food = { period: 'this_month', budget: 'food' } as const;

test('a sum is worked out in the usual order, and anything else is no sum', () => {
  const at = (sum: string) => workOut(sum, (s) => ({ total: 1608, count: 14, 'goal.left': 24333 } as Record<string, number>)[s]);
  assert.deepEqual([at('{total}/4'), at('({total}-8)*2+10/5'), at('1200/3'), at('{goal.left} / 3000')], [402, 3202, 400, 8.111]);
  for (const bad of ['', '4', '{total}', '{total}/0', '{total}/', '(1+2', '{total}-9999', '{salary}/2', '2**3', 'total/4', 'alert(1)', '1;2']) assert.equal(at(bad), undefined, bad);
});

test('its numbers are theirs, a count of people or months, or from the calendar', () => {
  assert.ok(maySum('{total}/4', 'split rapid with 3 of my freinds'));
  assert.ok(maySum('{total}/15', 'split it with 14 friends'));
  assert.ok(maySum('{goal.left}/3000', 'if I save 3,000 a month, when do I get there?'));
  assert.ok(maySum('{total}*20/100', 'cut food by 20%'));
  assert.ok(!maySum('{goal.left}/2500', 'when do I get there?'));
  assert.ok(maySum('{total}/40', 'and in a year?', ['{total}/40']));
});

test('a share shows the amount, what it is made of, and one lit block for each person', () => {
  const look: Look = { as: 'sum', of: food, sum: '{total}/4', title: 'each' };
  const d = draw(look, ledger, now)!;
  assert.ok(d.as === 'sum' && Math.round(d.value) === 1290);
  assert.deepEqual(leadOf(d, ledger, now, 'en-IN'), { amount: 1290, after: 'each: ₹5,160 ÷ 4', fold: ['Each', '₹1,290'] });
  const p = pictureOf(d, ledger, now, { part: () => '', side: () => '' })!;
  assert.deepEqual(p.lanes[0].groups.map((g) => g.marks.length), [1, 3]);
  assert.deepEqual(blocksIn('{total}*12'), { lit: 12, all: 12 });
  assert.equal(draw({ ...look, of: { ...food, names: ['Nowhere'] } }, ledger, now), undefined);
});

test('a place they misspelt may go by its name in the brief, and a title brings no number', () => {
  const sum = (more: object) => checkScreen({ looks: [{ as: 'sum', of: { period: 'this_month', names: ['Rapido'] }, sum: '{total}/4', title: 'each', ...more }] }, 'split rapid with 3 friends', seedCategories, undefined, now, ['Rapido']);
  assert.ok(sum({}));
  assert.equal(sum({ title: 'each of 4' }), undefined);
  assert.equal(sum({ sum: '{total}/40' }), undefined);
  assert.equal(sum({ of: { period: 'this_month', names: ['Ola'] } }), undefined);
});

test('brackets with only numbers in them are worked out first, so equal parts read and draw as equal parts', () => {
  assert.deepEqual(['{c1}/(5+1)', '({c1})/6', '{c1}*((2+1)*4)', '({c1}+{c2})/(3+1)', '{c1}/(7/3)', '{c1}-(2-5)'].map(folded), ['{c1}/6', '{c1}/6', '{c1}*12', '({c1}+{c2})/4', '{c1}/(7/3)', '{c1}-(2-5)']);
  assert.deepEqual(blocksIn(folded('{c1}/(5+1)')), { lit: 1, all: 6 });
});
