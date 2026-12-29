import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recapOf, type BadgePage, type Page, type PageKind, type PageOf, type Persona, type Recap } from '../../../brain/recap/index.ts';
import type { Ledger } from '../../../brain/now.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../../core/seed.ts';
import { earlierSpends } from '../../../core/seedEarlier.ts';
import type { Lang } from '../../../core/types.ts';
import { magazineCopy } from '../../../i18n/recap/magazine.ts';
import { drawingOf } from './drawings.ts';
import { beachIn } from './match.ts';
import { aloud, percentOf, tell, twoLines } from './tell.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const sample: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, choices: {} };
const recap = recapOf(sample, new Date(DEMO_NOW), 0)!;
const page = <K extends PageKind>(is: K) => recap.pages.find((p) => p.is === is) as PageOf<K>;
const told = (p: Page, lang: Lang = 'en-IN', r: Recap = recap) => tell(p, r, lang);
const past: Recap = { ...recap, back: 1, soFar: false, at: new Date(2026, 10, 30, 23, 59) };

const WHO: Persona[] = ['slayer', 'midnight', 'after8', 'minimalist', 'sayer', 'tracker'];
const badges: BadgePage[] = WHO.flatMap((who) => [1, 5, 128].map((count): BadgePage => ({ is: 'badge', who, count, ...((who === 'midnight' || who === 'after8') && { of: count + 3 }) })));
/** Pages with the longest names and the largest amounts, and with as little as there can be. */
const others: Page[] = [
  ...badges,
  { ...page('headline'), total: 10_000_000, count: 1 }, { is: 'headline', total: 90, count: 3, till: 26 }, { ...page('headline'), before: { total: 1, percent: 0, way: 'same' } },
  { ...page('danger'), weekday: 3, from: 0, to: 12 }, { ...page('danger'), weekday: 4, from: 12, to: 24 }, { ...page('danger'), from: 0, to: 24 }, { ...page('danger'), from: 17, to: 20 },
  { ...page('loyal'), shop: 'Shree Balaji General Stores', food: false }, { ...page('loyal'), shop: 'EatSure', visits: 128 },
  { ...page('leak'), spent: 112_300, places: [] }, { ...page('veto'), amount: 1_250_000, count: 1, skips: page('veto').skips.slice(0, 1) },
  { ...page('veto'), cancelled: [{ name: 'Video streaming', amount: 299 }] },
  { ...page('goal'), goal: 'Wedding of my sister in Nagpur', fromPlan: 0 }, { ...page('goal'), goal: 'Scooter', now: 1 },
];

test('the sample month in English', () => {
  assert.deepEqual(recap.pages.map((p) => told(p)), [
    { picture: 'bag', head: ['December'], print: ['₹14,260', '50 payments'], lines: ['So far, 2% less than by 26 November.'] },
    { picture: 'cone', name: 'When you spent the most', head: ['Saturdays', 'noon to 8 pm'], lines: ['32% of your food and shopping money.', '₹2,429 of ₹7,510.'] },
    { picture: 'bowl', ofTheirs: true, name: 'Where you went back', head: ['Swiggy', '6 orders'], lines: ['₹1,831 in all, about ₹305 each time.'] },
    { picture: 'tap', name: 'Small payments, added up', head: ['Drip, drip', '₹1,230'], lines: ['9 payments under ₹200 each.', told(page('leak')).lines[1]] },
    { picture: 'trophy', name: 'What you skipped', head: ['₹2,250', 'not spent'], lines: ['You said no 6 times.', 'The largest was sunglasses, ₹799.'] },
    { picture: 'coconut', ofTheirs: true, name: 'Your goal', head: ['Goa', '41% there'], lines: ['₹9,250 of ₹22,500.', '₹7,000 by your plan, ₹2,250 by saying no.'] },
    { picture: 'rosette', name: 'Your December badge', head: ['The After-8', 'Foodie'], print: ['7', 'of 10'], lines: ['7 of 10 food orders came after 8 pm.'] },
  ]);
  assert.match(told(page('leak')).lines[1], /^Most often .+\. Travel is left out\.$/);
  assert.equal(aloud(told(page('headline')), 'en-IN'), 'December. ₹14,260, 50 payments. So far, 2% less than by 26 November.');
  assert.equal(aloud(told(page('badge')), 'en-IN'), 'Your December badge. The After-8, Foodie. 7 of 10 food orders came after 8 pm.');
});

test('a month that is over is not told as one still going on', () => {
  const p: Page = { is: 'headline', total: 15_779, count: 29, till: 30, before: { total: 14_000, percent: 13, way: 'more' } };
  assert.deepEqual(told(p, 'en-IN', past).lines, ['13% more than October.']);
  assert.deepEqual(told({ ...p, before: undefined }, 'en-IN', past).lines, ['That was the whole month.']);
  for (const lang of LANGS) assert.doesNotMatch(aloud(told(p, lang, past), lang), /So far|अब तक|आतापर्यंत/);
});

test('when most was spent and the small payments state a fact, and never a feeling', () => {
  for (const p of [page('danger'), page('leak')]) assert.doesNotMatch(aloud(told(p), 'en-IN'), /impulse|splurge|waste|careful|too much|fee|delivery/i);
  const say = magazineCopy['en-IN'];
  assert.deepEqual([say.hours(0, 12), say.hours(12, 17), say.hours(17, 24), say.hours(0, 24)], ['before noon', 'noon to 5 pm', 'after 5 pm', 'all day']);
});

test('a picture is only shown where it is true', () => {
  assert.deepEqual(['Goa trip', 'गोवा', 'Beach holiday', 'Trip to Manali', 'Beach house', 'Goan sausage'].map(beachIn), ['Goa', 'गोवा', 'Beach holiday', undefined, undefined, undefined]);
  const manali = told({ ...page('goal'), goal: 'Trip to Manali' });
  assert.deepEqual([manali.picture, manali.head], [undefined, ['Trip to', 'Manali', '41% there']]);
  assert.equal(told({ ...page('loyal'), shop: 'Nykaa', food: false }).picture, undefined);
  assert.deepEqual([percentOf(0.996), percentOf(1), percentOf(0.41)], [99, 100, 41]);
});

test('every line of a headline fits the page, whatever it says', () => {
  assert.deepEqual(twoLines('Down payment for a flat'), ['Down payment', 'for a flat']);
  for (const lang of LANGS) for (const p of [...recap.pages, ...others]) {
    const d = drawingOf(told(p, lang));
    for (const x of [...d.behind, ...(d.front ?? [])]) assert.ok(x.size >= 24 && x.feet > d.from && x.feet < d.to, `${lang} ${p.is} ${x.text} ${x.size}`);
    if (d.print) assert.ok(d.print.large.size >= 40, `${lang} ${p.is} ${d.print.large.text}`);
    assert.ok(d.to - d.from <= 660);
  }
});

test('Hindi and Marathi have no English left in them, and the same amounts', () => {
  const names = [...new Set([...sample.spends.map((s) => s.merchant), 'Video streaming', 'Shree Balaji General Stores', 'EatSure', 'Wedding of my sister in Nagpur', 'Wedding of my', 'sister in Nagpur', 'Scooter'])].sort((a, b) => b.length - a.length);
  const figures = (x: string) => (x.match(/₹[\d,]+/g) ?? []).map((n) => n.replace(/,$/, '')).sort();
  for (const lang of ['hi-IN', 'mr-IN'] as const) for (const p of [...recap.pages, ...others]) {
    const [t, en] = [told(p, lang), told(p)];
    const all = [t.name ?? '', ...t.head, ...(t.print ?? []), ...t.lines].join(' ');
    assert.doesNotMatch(names.reduce((s, n) => s.replaceAll(n, ''), all), /[A-Za-z]/, all);
    assert.deepEqual(figures(aloud(t, lang)), figures(aloud(en, 'en-IN')), `${lang} ${p.is}`);
    assert.equal(t.picture, en.picture);
  }
});
