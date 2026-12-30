import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formula } from './formula.ts';

const F = { max: { takes: [1, 9] as [number, number], run: Math.max }, half: { takes: [1, 1] as [number, number], run: (n: number) => n / 2 } };
const of = (text: string, names: [string, number][] = []) => formula(text, new Map(names), F)?.value;

test('a formula is worked out by the rules of arithmetic, with Indian commas and names', () => {
  assert.equal(of('68,500 - 25,239 - 20,000'), 23_261);
  assert.equal(of('2 + 3 * (4 - 1) / 3'), 5);
  assert.equal(of('₹5,00,000 / 60'), 5_00_000 / 60);
  assert.equal(of('s1 / 3', [['s1', 42_000]]), 14_000);
  assert.equal(of('-(2 - 5) × 2'), 6);
});
test('a comma parts what a function is given, and groups digits inside one number', () => {
  assert.equal(of('max(4200, 900)'), 4200);
  assert.equal(of('max(900,42)'), 900);
  assert.equal(of('max(1,20,000, 5)'), 1_20_000);
  assert.equal(of('half(max(2, 8)) + 1'), 5);
});
test('what is no formula gives nothing, and nothing is ever run', () => {
  for (const x of ['', '2 +', '(2', '2 2', '1/0', 's9 + 1', 'max()', 'half(1, 2)', 'constructor(1)', 'process.exit(1)', '2 ** 3', 'a = 2', '1'.repeat(400)]) assert.equal(of(x), undefined, x);
});
test('it tells which numbers were written, so each can be held against what is known', () => {
  const read = formula('s1 - 6,000 + half(80)', new Map([['s1', 10_000]]), F)!;
  assert.deepEqual([read.value, read.written, read.calls], [4_040, [6_000, 80], [{ name: 'half', given: [80] }]]);
});
