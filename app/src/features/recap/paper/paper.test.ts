import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Page, PageKind, PageOf, Persona, Recap } from '../../../brain/recap/index.ts';
import type { Lang } from '../../../core/types.ts';
import { paperCopy, saidOf, told } from '../../../i18n/recap/paper.ts';
import { fitted, widthOf } from './fit.ts';

const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const NOW = new Date(2026, 11, 26, 11);
const pages: { [K in Exclude<PageKind, 'feature'>]: PageOf<K> } = {
  headline: { is: 'headline', total: 14_260, count: 50, till: 26, before: { total: 14_599, percent: 2, way: 'less' } },
  danger: { is: 'danger', weekday: 6, from: 12, to: 20, spent: 2429, count: 6, of: 7510, percent: 32 },
  loyal: { is: 'loyal', shop: 'Swiggy', food: true, visits: 6, spent: 1831, each: 305 },
  leak: { is: 'leak', under: 200, count: 9, spent: 1230, places: [{ name: 'Blinkit', count: 3 }, { name: 'Zepto', count: 2 }] },
  veto: { is: 'veto', amount: 2250, count: 6, skips: [{ id: 'a', item: 'Coffee', amount: 120, on: NOW, budget: 'food' }, { id: 'b', item: 'Sunglasses', amount: 799, on: NOW, budget: 'shopping' }], cancelled: [] },
  goal: { is: 'goal', goal: 'Goa trip', thing: 'trip', saved: 9250, target: 22_500, fromPlan: 7000, fromSkips: 2250, was: 0.02, now: 0.41 },
  badge: { is: 'badge', who: 'after8', count: 7, of: 10 },
};
const all = Object.values(pages) as Page[];
const recap: Recap = { id: 'month:2026-12', kind: 'month', back: 0, at: NOW, soFar: true, pages: all };
const past: Recap = { ...recap, id: 'month:2026-11', back: 1, at: new Date(2026, 10, 30, 23, 59), soFar: false };
const says = (p: Page, r = recap, lang: Lang = 'en-IN') => saidOf(p, r, lang).replaceAll('\u00a0', ' ');
const WHO: Persona[] = ['slayer', 'midnight', 'after8', 'minimalist', 'sayer', 'tracker'];

test('the seven pages say what was asked for', () => {
  assert.deepEqual(all.map((p) => says(p)), [
    'December spends 2% less. ₹14,260. Spent so far, in 50 payments. By this day in November: ₹14,599.',
    'Saturdays, noon to 8 pm. 32% of your food and shopping money: ₹2,429 of ₹7,510.',
    'A regular at Swiggy. Six orders, ₹1,831. About ₹305 each time.',
    '₹1,230, drop by drop. Nine payments, each under ₹200. Travel is left out. Most often: Blinkit, Zepto.',
    '₹2,250 not spent, by saying no six times. The largest no: Sunglasses, ₹799.',
    'Goa trip, 41% packed. ₹9,250 of ₹22,500. ₹7,000 from your plan, ₹2,250 from saying no.',
    'The After-8 Foodie. Seven of ten food orders came after 8 pm.',
  ]);
});

test('when most was spent names its hours, and never an impulse', () => {
  const hours = (from: number, to: number) => told({ ...pages.danger, from, to }, recap, 'en-IN').title;
  assert.deepEqual([hours(0, 12), hours(0, 24), hours(20, 24), hours(17, 20), hours(12, 24)], ['Saturdays, before noon', 'Saturdays, all day', 'Saturdays, after 8 pm', 'Saturdays, 5 pm to 8 pm', 'Saturdays, after noon']);
  for (const p of all) assert.doesNotMatch(says(p), /impulse|fee|waste|should|midnight/i);
});

test('without last month there is no comparison, and an equal month has its own headline', () => {
  assert.equal(says({ ...pages.headline, before: undefined }), 'What December came to. ₹14,260. Spent so far, in 50 payments.');
  assert.match(says({ ...pages.headline, before: { total: 14_260, percent: 0, way: 'same' } }), /^December keeps pace with November\./);
  assert.match(says({ ...pages.headline, before: { total: 10_000, percent: 43, way: 'more' } }), /^December spends 43% more\./);
});

test('a plan is only ever stopped in their own words', () => {
  assert.equal(says({ ...pages.veto, amount: 649, count: 1, skips: [], cancelled: [{ name: 'Netflix', amount: 649 }] }), '₹649 not spent, by saying no once. You told us that you stopped Netflix, ₹649.');
  assert.match(says({ is: 'badge', who: 'slayer', count: 1 }), /You told us/);
});

test('a goal says where its money comes from, and packs only for a trip', () => {
  assert.match(says({ ...pages.goal, fromSkips: 0, fromPlan: 9250 }), /All of it from your plan\./);
  assert.match(says({ ...pages.goal, goal: 'Laptop', thing: undefined }), /^Laptop, 41% there\./);
});

test('a finished month says nothing about so far', () => {
  for (const p of all) assert.doesNotMatch(says(p, past), /so far|this month|this day|spends/);
});

test('every page and badge speaks in all three languages, without a hole', () => {
  const badges = WHO.map((who): Page => ({ is: 'badge', who, count: 6, ...((who === 'midnight' || who === 'after8') && { of: 10 }) }));
  for (const r of [recap, past]) for (const lang of LANGS) for (const p of [...all, ...badges]) {
    const words = says(p, r, lang);
    assert.doesNotMatch(words, /undefined|NaN|null/, words);
    if (lang !== 'en-IN') assert.match(told(p, r, lang).title, /[\u0900-\u097F]/, words);
  }
  for (const lang of LANGS) assert.deepEqual(Object.keys(paperCopy[lang]), Object.keys(paperCopy['en-IN']));
});

test('a name in Latin letters is as wide beside Devanagari as alone', () => {
  assert.ok(Math.abs(widthOf('Smart Bazaar चे') - widthOf('Smart Bazaar') - widthOf(' चे')) < 0.001);
});

test('a headline always fits the page', () => {
  const long: Page[] = [{ ...pages.loyal, shop: 'Reliance Smart Bazaar' }, { ...pages.goal, goal: 'Emergency fund for the family', thing: undefined }, { ...pages.leak, spent: 100_000 }, ...WHO.map((who): Page => ({ is: 'badge', who, count: 6, of: 10 }))];
  for (const lang of LANGS) for (const p of [...all, ...long]) {
    const words = told(p, recap, lang).title;
    const { text, size } = fitted(words, 324, 60, 3);
    const lines = text.split('\n');
    assert.equal(lines.join(' '), words);
    assert.ok(lines.length <= 3 && size >= 24, `${words}: ${size}`);
    for (const x of lines) assert.ok((widthOf(x) - (/[\u0900-\u097F]/.test(words) ? 0 : x.length * 0.014)) * size <= 324, text);
  }
});
