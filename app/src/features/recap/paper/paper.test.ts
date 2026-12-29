import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recapOf, type Page, type PageKind, type PageOf, type Recap } from '../../../brain/recap/index.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../../../core/seed.ts';
import { earlierSpends } from '../../../core/seedEarlier.ts';
import type { Lang, Skip, Spend } from '../../../core/types.ts';
import { figureOf, paperCopy, saidOf, told } from '../../../i18n/recap/paper.ts';
import { chartOf } from './chart.ts';
import { fitted, widthOf } from './fit.ts';

const NOW = new Date(DEMO_NOW);
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const sample = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const recap = (change: { spends?: (s: Spend) => Spend; skips?: (s: Skip) => Skip } = {}, back = 0): Recap =>
  recapOf({ ...sample, spends: sample.spends.map(change.spends ?? ((s) => s)), skips: sample.skips.map(change.skips ?? ((s) => s)) }, NOW, back)!;
const pageOf = <K extends PageKind>(r: Recap, is: K) => r.pages.find((p): p is PageOf<K> => p.is === is)!;
const bigger = (s: Spend): Spend => (s.merchant === 'Croma' ? { ...s, item: 'Samsung Galaxy Book Ultra', amount: 125_000 } : s);

test('the sample month is told as it was designed', () => {
  const r = recap();
  assert.deepEqual(r.pages.map((p) => told(p, r, 'en-IN', NOW).title), ['November bought the headphones', 'December is ₹339 lower', 'Dinner arrived by app', 'Sunglasses stay in the shop', 'To let go', 'Goa, nine days early']);
  assert.equal(saidOf(pageOf(r, 'cover'), r, 'en-IN'), 'November bought the headphones. December is ₹339 lower so far, and one purchase explains it. 50 payments, ₹14,260 in all. All four are within their limits.');
  assert.deepEqual(told(pageOf(r, 'habit'), r, 'en-IN').lines, ['Ten orders, seven after 8 pm.', 'They came to ₹2,731. By this day in November, eight orders had cost ₹2,780. That is two more orders, for ₹49 less.']);
  assert.deepEqual(told(pageOf(r, 'ahead'), r, 'en-IN', NOW).lines, ['Likely by 17 February now.', 'It was the 26th, before your six skips.', 'Two fewer food orders a month would keep about ₹540.']);
});

test('a thing without a picture is told by its price', () => {
  const r = recap({ spends: ({ item, ...s }) => (s.merchant === 'Croma' ? s : { ...s, item }), skips: (s) => ({ ...s, item: '' }) });
  const [cover, unbought] = [pageOf(r, 'cover'), pageOf(r, 'unbought')];
  assert.deepEqual([told(cover, r, 'en-IN').title, figureOf(cover.lead)], ['November paid one big bill', '₹3,499']);
  assert.deepEqual([told(unbought, r, 'en-IN').title, figureOf(unbought)], ['Looked at, and left there', '₹799']);
  assert.match(told(cover, r, 'en-IN').lines[0], /^Paid at Croma on 6 November\.$/);
});

test('a finished month is told in the past, and says nothing about so far', () => {
  const r = recap({}, 1);
  for (const p of r.pages) assert.doesNotMatch(saidOf(p, r, 'en-IN', NOW), /so far|this month|By this day/);
});

test('every page speaks in all three languages, natively and without a hole', () => {
  for (const r of [recap(), recap({}, 1), recap({ spends: bigger })]) for (const lang of LANGS) for (const p of r.pages) {
    const words = saidOf(p, r, lang, NOW);
    assert.doesNotMatch(words, /undefined|NaN|null/, words);
    if (lang !== 'en-IN') assert.match(told(p, r, lang, NOW).title, /[\u0900-\u097F]/);
  }
  for (const lang of LANGS) assert.deepEqual(Object.keys(paperCopy[lang]), Object.keys(paperCopy['en-IN']));
});

test('a headline always fits the page', () => {
  const titles = (r: Recap, lang: Lang) => r.pages.map((p: Page) => told(p, r, lang, NOW).title);
  const all = LANGS.flatMap((lang) => [...titles(recap(), lang), ...titles(recap({ spends: bigger, skips: (s) => ({ ...s, item: 'Noise cancelling Bluetooth headset' }) }), lang)]);
  for (const words of all) {
    const { text, size } = fitted(words, 324, 60, 3);
    const lines = text.split('\n');
    assert.equal(lines.join(' '), words);
    assert.ok(lines.length <= 3 && size >= 18, `${words}: ${size}`);
    for (const x of lines) assert.ok((widthOf(x) - (/[\u0900-\u097F]/.test(x) ? 0 : x.length * 0.014)) * size <= 324, text);
  }
});

test('taking the payment out moves the line to where it would have been', () => {
  const x = chartOf(pageOf(recap(), 'story'), 342, 270, 150);
  assert.equal(x.isCut, false);
  const last = (d: string) => Number(d.match(/V([\d.]+)$/)![1]);
  const [now, before] = [last(x.now), last(x.second)];
  assert.ok(before < now, 'last month ends higher');
  assert.ok(before + x.drop > now, 'and lower without that payment');
  assert.ok(Math.abs((x.base - before - x.drop) / (x.base - before) - 11_100 / 14_599) < 0.01);
  assert.ok(x.low.y + x.low.h <= x.base);
});

test('a payment that dwarfs the month is cut, and both months can still be read', () => {
  const x = chartOf(pageOf(recap({ spends: bigger }), 'story'), 342, 270, 150);
  assert.equal(x.isCut, true);
  assert.ok(x.base - Number(x.now.match(/V([\d.]+)$/)![1]) > 80);
});
