import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import type { Lang } from '../core/types.ts';
import { sampleTips } from '../services/sampleTips.ts';
import { fillIn } from './forAI.ts';
import type { Ledger } from './now.ts';
import { inOrder, noteFor, swapIn } from './tips.ts';
import { waysOf } from './ways.ts';

const NOW = new Date(DEMO_NOW);
const ledger = (lang: Lang = 'en-IN') => ({ categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: { ...seedProfile, lang }, wishes: [], choices: {} }) as unknown as Ledger;
const l = ledger();
const ways = waysOf(l, NOW);

test('a tip is about the shop or plan behind its way, and fits when they pay there', () => {
  const { sheet, key } = noteFor(l, ways, NOW)!;
  assert.deepEqual(sheet.ways.map((w) => [w.kind, w.about && key.names[w.about], w.soon]), [['plan', 'Video streaming', true], ['orders', 'Swiggy', undefined], ['cabs', 'Uber', undefined]]);
  const said = (lang: Lang) => { const m = noteFor(ledger(lang), waysOf(ledger(lang), NOW), NOW)!; return fillIn(sampleTips(m.sheet), m.key).map((t) => t.say); };
  assert.deepEqual(said('en-IN'), [
    'If you can’t remember opening Video streaming this month, let it go before it renews.',
    'Most orders on Swiggy come in the evening. Have dinner sorted on two of those days.',
    'Pick two trips you know about in advance, and take the metro.',
  ]);
  // The samples pass the same check as a model's words, in every language.
  for (const lang of ['hi-IN', 'mr-IN'] as const) assert.equal(said(lang).length, 3, lang);
});

test('AI chooses the order, but what leaves tomorrow is still first', () => {
  const [plan, orders, cabs] = ways;
  const tip = (w: typeof plan) => ({ id: w.id, say: 'x' });
  assert.deepEqual(inOrder(ways, [tip(cabs), tip(orders)]), [plan, cabs, orders]);
  assert.deepEqual(inOrder(ways, []), ways);
});

test('a habit they removed is told to nobody', () => {
  assert.ok(noteFor(l, ways, NOW)!.sheet.habits.includes('late_orders'));
  assert.ok(!noteFor({ ...l, forgotten: ['late_orders'] }, ways, NOW)!.sheet.habits.includes('late_orders'));
});

test('the page shows a swap that is really in the note', () => {
  const made = noteFor(l, ways, NOW)!;
  const x = swapIn(l, made, NOW)!;
  const told = made.sheet.places.find((p) => p.tag === x.tag)!;
  assert.deepEqual([x.name, x.tag, x.share, x.paid, x.hours], ['Swiggy', 'food_app_1', told.spent.share, told.paid, told.hours]);
  assert.equal(x.amount, seedSpends.filter((s) => s.merchant === 'Swiggy').reduce((n, s) => n + s.amount, 0));
});
