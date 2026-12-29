import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthState } from '../core/money.ts';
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
    assert.deepEqual([day.amount, day.caption], [rupees(monthState(seedCategories, seedSpends, date).left), 'left this month']);
  }
  const over = widgetOn({ ...ledger, spends: [{ ...dinner, amount: 18000, source: 'manual' }] }, at);
  assert.equal(over.kind, 'over');
  assert.equal(over.amount, '₹500');
});

test('its bar colours what is left, and once over, only what lies past the budgets', () => {
  const { left, limit, tone } = monthState(seedCategories, seedSpends, at);
  const day = widgetOn(ledger, at);
  assert.deepEqual([day.share, day.tone], [left / limit, tone]);
  const over = widgetOn({ ...ledger, spends: [{ ...dinner, amount: 2 * limit, source: 'manual' }] }, at);
  assert.deepEqual([over.share, over.tone], [0.5, 'over']);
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
  const goal = { ...ledger.goal, wallet: [...ledger.goal.wallet!, { id: skip.id, at: skip.at, amount: 500, by: 'skip' as const }] };
  assert.equal(widgetOn({ ...ledger, goal, skips: [...seedSkips, { ...skip, goal: 500 }] }, at).detail, 'Added, and Goa trip comes 2 days sooner');
});

test('it speaks the language of the app', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const day = widgetOn({ ...ledger, profile: { lang } }, at);
    assert.equal(day.caption, { 'en-IN': 'left this month', 'hi-IN': 'इस महीने बाकी', 'mr-IN': 'या महिन्यात बाकी' }[lang]);
    if (lang !== 'en-IN') assert.doesNotMatch(day.detail, /[a-z]/i);
  }
});
