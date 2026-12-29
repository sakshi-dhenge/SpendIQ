import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthState } from '../core/money.ts';
import { monthOf } from '../core/month.ts';
import { rupees } from '../core/format.ts';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { widgetOn } from './widget.ts';

const at = new Date('2026-12-26T21:00:00');
const ledger = { categories: seedCategories, spends: seedSpends, goal: seedGoal, skips: seedSkips, profile: seedProfile };
const dinner = { id: 'plan', merchant: 'dinner', at: at.toISOString(), amount: 1200, categoryId: 'food', source: 'plan' as const };
const skip = { id: 'skip', item: 'shirt', at: at.toISOString(), amount: 500, goal: 0, categoryId: 'shopping' };

test('the widget and Home agree across a new month, including a month over budget', () => {
  for (const date of [at, new Date('2027-01-01T00:00:00'), new Date('2027-02-01T00:00:00')]) {
    const day = widgetOn(ledger, date);
    const home = monthOf(ledger, date);
    assert.deepEqual([day.amount, day.caption], [rupees(monthState(seedCategories, seedSpends, date).left), 'left this month']);
    assert.equal(day.bars.length, home.days.length);
    assert.deepEqual(day.kept, home.days.filter((d) => d.kept).map((d) => d.day));
  }
  const over = widgetOn({ ...ledger, spends: [{ ...dinner, amount: 18000, source: 'manual' }] }, at);
  assert.equal(over.kind, 'over');
  assert.equal(over.amount, '₹500');
});

test('the bars are only what was spent, and every coming day is empty', () => {
  const { bars, today } = widgetOn(ledger, at);
  const { days } = monthOf(ledger, at);
  assert.equal(Math.max(...bars), 100);
  assert.ok(bars.slice(0, today).every((b, i) => (b > 0) === (days[i].spent > 0)));
  assert.ok(bars.slice(today).every((b) => b === 0));
});

test('a plan beats a skip, and goal days only change after sending money', () => {
  const skipped = { ...ledger, skips: [...seedSkips, skip] };
  const planned = { ...skipped, spends: [...seedSpends, dinner] };
  const day = widgetOn(planned, at);
  assert.equal(day.kind, 'plan');
  assert.equal(day.caption, 'for dinner today');
  const kept = widgetOn(skipped, at);
  assert.equal(kept.headline, 'You kept ₹500');
  assert.equal(kept.detail, 'Still in your budget');
  // Shopping has 1,650 left, so skipping something dearer keeps only that much.
  assert.equal(widgetOn({ ...ledger, skips: [...seedSkips, { ...skip, amount: 5000 }] }, at).amount, '₹1,650');
  assert.equal(widgetOn({ ...ledger, skips: [...seedSkips, { ...skip, goal: 500 }] }, at).detail, 'Goa trip comes 2 days sooner');
});

test('it speaks the language of the app', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const day = widgetOn({ ...ledger, profile: { lang } }, at);
    assert.equal(day.caption, { 'en-IN': 'left this month', 'hi-IN': 'इस महीने बाकी', 'mr-IN': 'या महिन्यात बाकी' }[lang]);
    if (lang !== 'en-IN') assert.doesNotMatch(day.detail, /[a-z]/i);
  }
});
