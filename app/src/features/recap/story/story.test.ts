import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recapOf, type AheadPage, type HabitPage, type Page, type Recap } from '../../../brain/recap/index.ts';
import { earlierSpends } from '../../../core/seedEarlier.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../../../core/seed.ts';
import type { Lang } from '../../../core/types.ts';
import { storyCopy, storyWords } from '../../../i18n/recap/story.ts';
import { sceneOf } from './scenes.ts';
import { headline } from './style.ts';

const now = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const recap = recapOf(ledger, now, 0)!;
const page = <K extends Page['is']>(is: K) => recap.pages.find((p) => p.is === is) as Extract<Page, { is: K }>;
const orders = (count: number, late?: number): HabitPage => ({ is: 'habit', of: 'orders', count, spent: 100000, till: 26, ...(late !== undefined && { late }) });
const cabs: HabitPage = { is: 'habit', of: 'cabs', count: 5, spent: 1100, each: 220, metro: { count: 1, spent: 60, each: 60 }, swaps: 2, keeps: 320 };
const towards = (goal: string): AheadPage => ({ is: 'ahead', ways: true, end: { how: 'early', goal, on: new Date(2027, 1, 17), was: new Date(2027, 1, 26), days: 9, skips: 6 } });
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];

test('the sample month is told in these words', () => {
  const said = recap.pages.map((p) => { const { title, counted, line } = storyWords(p, recap, 'en-IN'); return [title, ...(counted ? [counted] : []), line]; });
  assert.deepEqual(said, [
    ['Your December', '50 payments, ₹14,260 in all', 'Up to 26 December.'],
    ['One big buy in November.', 'Headphones, ₹3,499.\nLeave it out, and December so far is ₹3,160 higher.'],
    ['Dinner came to your door.', '10 food orders.\n7 came after 8 pm.'],
    ['Left in the shop.', 'Sunglasses, ₹799.\nOne of 6 things you skipped.'],
    ['Video streaming: keep it?', '₹299 leaves tomorrow.'],
    ['Goa trip, 9 days early.', 'Likely by 17 February.\nYou skipped 6 things.'],
  ]);
});

test('a scene shows only what is true for this person', () => {
  assert.deepEqual(recap.pages.map(sceneOf), ['city', 'blue', 'night', 'shop', 'home', 'bay']);
  // The delivery comes in the dark, so it isn't for orders at lunch, for orders with no time, or for cabs.
  assert.deepEqual([orders(10, 4), orders(10), cabs].map(sceneOf), ['city', 'city', 'city']);
  assert.deepEqual(['Goa trip', 'गोवा ट्रिप', 'Beach house', 'New phone', 'Ladakh trip', 'Goat farm'].map((g) => sceneOf(towards(g))), ['bay', 'bay', 'bay', 'city', 'city', 'city']);
  assert.equal(sceneOf({ is: 'ahead', ways: false, end: { how: 'left', left: 100 } }), 'city');
});

/** Pages with other names, amounts and gaps than the sample's. */
const others = (): Page[] => {
  const [skip, big, charge] = [page('unbought'), page('story'), page('decide')];
  const long = 'Handwoven Maheshwari silk cotton dupatta';
  return [
    orders(12, 12), orders(9, 2), orders(8), cabs, { ...orders(9, 1), before: { count: 11, spent: 100000 } } as HabitPage,
    { ...skip, count: 1, largest: { id: 'a', amount: 100000, on: now, budget: 'food' } }, { ...skip, largest: { ...skip.largest, item: long } },
    { ...big, big: { ...big.big, item: undefined, shop: long, amount: 100000 } },
    { ...charge, opened: new Date(2026, 10, 21) }, { ...charge, charge: { ...charge.charge, merchant: long, amount: 100000 } },
    towards(long), { is: 'ahead', ways: false, end: { how: 'on_track', goal: 'Home', on: now } }, { is: 'ahead', ways: false, end: { how: 'on_track', goal: long, on: now } }, { is: 'ahead', ways: false, end: { how: 'left', left: 100000 } },
  ];
};

test('every page has its words, with names and amounts of any length', () => {
  const months: Recap[] = [recap, { ...recap, soFar: false, back: 1 }];
  for (const lang of LANGS) for (const r of months) for (const p of [...recap.pages, ...others()]) {
    const { title, counted = '', line } = storyWords(p, r, lang);
    assert.doesNotMatch([title, counted, line].filter(Boolean).join(' '), /undefined|NaN|\b1 (things|days|payments|metro rides)\b|\.\.|।।| {2}/);
    assert.ok(line || !r.soFar, title);
    assert.ok(title.split(/\s+/).length <= 7, title);
    if (lang !== 'en-IN') assert.match(title, /[\u0900-\u097F]/);
  }
  for (const lang of LANGS) for (const how of ['kept', 'cancelled'] as const) assert.ok(storyCopy[lang].decided(page('decide'), how).title);
});

test('a headline is at most two lines, and never wider than its page', () => {
  for (const lang of LANGS) for (const p of [...recap.pages, ...others()]) {
    const { title } = storyWords(p, recap, lang);
    const { lines, style } = headline(title, { width: 312, height: 90, largest: 52 });
    assert.ok(lines.split('\n').length <= 2);
    assert.equal(lines.replace('\n', ' '), title);
    assert.ok(style.fontSize! >= 30, `${title} ${style.fontSize}`);
  }
});
