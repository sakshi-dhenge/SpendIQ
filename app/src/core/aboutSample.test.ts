import assert from 'node:assert/strict';
import { test } from 'node:test';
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
