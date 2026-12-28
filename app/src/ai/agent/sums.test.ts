import assert from 'node:assert/strict';
import { test } from 'node:test';
import { depositAfter, emiFor, monthsFor, owedOn, payEarly, priceAfter, savedAfter } from './sums.ts';

const near = (a: number, b: number, by = 1) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test('money over time agrees with the calculators of banks and funds', () => {
  near(savedAfter(5000, 36, 12), 215_384);
  near(depositAfter(100_000, 7, 12), 107_186);
  const emi = emiFor(100_000, 12, 12);
  near(emi, 8885);
  near(owedOn(emi, 12, 12), 100_000);
  const early = payEarly(emiFor(300_000, 12, 36), 12, 36, 50_000)!;
  assert.equal(early.months, 30);
  near(early.saved, 19_430, 2);
  near(priceAfter(1000, 6, 24), 1123.6);
});

test('with no rate it is only what was put in, and saving for a goal is a SIP read backwards', () => {
  assert.deepEqual([savedAfter(500, 12), savedAfter(500, 12, 0, 1000), emiFor(1200, 0, 12), monthsFor(15_000, 5000), monthsFor(15_500, 5000)], [6000, 7000, 100, 3, 4]);
  assert.equal(monthsFor(savedAfter(5000, 36, 12), 5000, 12), 36);
  assert.equal(payEarly(1000, 12, 12, 1_000_000)!.months, 0);
});
