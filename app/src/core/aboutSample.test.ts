import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ownFacts } from '../../sim/own.ts';
import { emptyBook, notice } from './about.ts';
import { firstTrueThing, noticedFrom } from './aboutNotice.ts';
import { sampleLook, sampleSaving, withSample } from './aboutSample.ts';
import { categoryState } from './money.ts';
import { DEMO_NOW, seedCategories } from './seed.ts';

test('the sample first look finds something true, and agrees with the month it leads to', () => {
  const now = new Date(DEMO_NOW);
  const look = sampleLook();
  const book = notice(emptyBook, noticedFrom({ spends: look.spends, skips: [], categories: seedCategories, verdicts: [], payday: 1 }, now), now);
  assert.equal(firstTrueThing(book, now)?.key, 'habit');
  const known = withSample({ book: emptyBook, verdicts: [] }, 'en-IN').book.facts;
  for (const told of [...look.noticed, look.isThisRent[0].ifYes]) assert.deepEqual(known.find((f) => f.key === told.key)?.value, told.value);
  // Rent, the goal and every budget fit in the salary.
  const pay = look.noticed.find((n) => n.key === 'pay')!.value as number;
  assert.ok(look.isThisRent[0].ifYes.value.amount + sampleSaving.amount + seedCategories.reduce((n, k) => n + categoryState(k, [], now).limit, 0) <= pay);
});

test('an invented person is never given the sample month’s goal, rent or salary', () => {
  const goal = { name: 'Goa trip', target: 40_000, startedOn: '2026-11-09', planDays: 120 };
  const own = ownFacts({ book: emptyBook, verdicts: [] }, { goal, profile: { monthlyPay: 0 } }, new Date(DEMO_NOW));
  // The app adds the sample's answers to everybody on the sample's clock.
  for (const lang of ['en-IN', 'hi-IN'] as const) {
    const { book, verdicts } = withSample(own, lang);
    assert.deepEqual([book.facts.map((f) => [f.key, f.value]), verdicts], [[['goal', { name: 'Goa trip', amount: 40_000, by: '2027-03-09' }]], []]);
  }
});
