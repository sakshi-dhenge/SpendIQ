import assert from 'node:assert/strict';
import { test } from 'node:test';
import { monthState } from '../core/money.ts';
import { monthOf } from '../core/month.ts';
import { rupees } from '../core/format.ts';
import { noteFor, type Note } from '../core/notes.ts';
import { seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { widgetOn } from './widget.ts';

const at = new Date('2026-12-26T21:00:00');
const ledger = { demo: false, categories: seedCategories, spends: seedSpends, goal: seedGoal, skips: seedSkips, profile: seedProfile };
const dinner = { id: 'plan', merchant: 'dinner', at: at.toISOString(), amount: 1200, categoryId: 'food', source: 'plan' as const };
const skip = { id: 'skip', item: 'shirt', at: at.toISOString(), amount: 500, goal: 0, categoryId: 'shopping' };
const note: Note = { id: 'note', at: '2026-12-20T17:00:00', categoryId: 'food', words: 'ghar pe dal hai', shown: 0, from: 21, until: 25, on: '2026-12-26' };

test('the widget and Home agree across a new month, including a month over budget', () => {
  for (const date of [at, new Date('2027-01-01T00:00:00'), new Date('2027-02-01T00:00:00')]) {
    const day = widgetOn(ledger, [], date);
    const home = monthOf(ledger, date);
    assert.deepEqual([day.amount, day.caption], [rupees(monthState(seedCategories, seedSpends, date).left), 'left this month']);
    assert.equal(day.bars.length, home.days.length);
    assert.deepEqual(day.kept, home.days.filter((d) => d.kept).map((d) => d.day));
  }
  const over = widgetOn({ ...ledger, spends: [{ ...dinner, amount: 18000, source: 'manual' }] }, [], at);
  assert.equal(over.kind, 'over');
  assert.equal(over.amount, '₹500');
});

test('the bars are only what was spent, and every coming day is empty', () => {
  const { bars, today } = widgetOn(ledger, [], at);
  const { days } = monthOf(ledger, at);
  assert.equal(Math.max(...bars), 100);
  assert.ok(bars.slice(0, today).every((b, i) => (b > 0) === (days[i].spent > 0)));
  assert.ok(bars.slice(today).every((b) => b === 0));
});

test('a timed note overlays a plan, a plan beats a skip, and goal days only change after sending money', () => {
  const skipped = { ...ledger, skips: [...seedSkips, skip] };
  const planned = { ...skipped, spends: [...seedSpends, dinner] };
  const day = widgetOn(planned, [note], at);
  assert.equal(day.notes[0].by, 'You, on Sunday');
  assert.match(widgetOn(planned, [{ ...note, at: '2026-12-26T09:30:00' }], at).notes[0].by, /^You, 9:30/);
  assert.equal(day.kind, 'plan');
  assert.equal(day.caption, 'for dinner today');
  const kept = widgetOn(skipped, [], at);
  assert.equal(kept.headline, 'You kept ₹500');
  assert.equal(kept.detail, 'Still in your budget');
  // Shopping has 1,650 left, so skipping something dearer keeps only that much.
  assert.equal(widgetOn({ ...ledger, skips: [...seedSkips, { ...skip, amount: 5000 }] }, [], at).amount, '₹1,650');
  assert.equal(widgetOn({ ...ledger, skips: [...seedSkips, { ...skip, goal: 500 }] }, [], at).detail, 'Goa trip comes 2 days sooner');
});

test('the date rolls at midnight but notes still belong to the previous evening until 5 am', () => {
  for (const n of [note, { ...note, until: undefined }, { ...note, answered: at.toISOString() }, { ...note, shown: 4 }]) {
    for (const hour of ['26T20:59', '26T21:00', '27T00:00', '27T01:00', '27T04:59', '27T05:00', '27T21:00']) {
      const time = new Date('2026-12-' + hour);
      const minute = time.getHours() * 60 + time.getMinutes();
      const active = widgetOn(ledger, [n], time).notes.find((w) => w.from <= minute && minute < w.until);
      assert.equal(!!active, !!noteFor([n], 'food', time), hour);
    }
  }
  const sample = widgetOn({ ...ledger, demo: true }, [note], at);
  assert.deepEqual(sample.notes.map((n) => [n.from, n.until]), [[0, 1440]]);
});

test('only the surrounding words change language', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) {
    const day = widgetOn({ ...ledger, profile: { lang } }, [note], at);
    assert.equal(day.notes[0].quote, '“ghar pe dal hai”');
    assert.equal(day.notes[0].detail, { 'en-IN': '₹840 left for food', 'hi-IN': 'खाने के लिए ₹840 बाकी', 'mr-IN': 'खाण्यासाठी ₹840 बाकी' }[lang]);
    assert.equal(day.caption, { 'en-IN': 'left this month', 'hi-IN': 'इस महीने बाकी', 'mr-IN': 'या महिन्यात बाकी' }[lang]);
    if (lang !== 'en-IN') assert.doesNotMatch(day.detail + day.notes[0].detail + day.notes[0].by, /[a-z]/i);
  }
});
