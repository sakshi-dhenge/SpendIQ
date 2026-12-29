import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recapOf, type BadgePage, type Page, type Persona, type Recap } from '../../../brain/recap/index.ts';
import { earlierSpends } from '../../../core/seedEarlier.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../../../core/seed.ts';
import type { Lang } from '../../../core/types.ts';
import { storyWords } from '../../../i18n/recap/story.ts';
import { sceneOf } from './scenes.ts';
import { headline } from './style.ts';

const now = new Date(DEMO_NOW);
const ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile };
const recap = recapOf(ledger, now, 0)!;
const page = <K extends Page['is']>(is: K) => recap.pages.find((p) => p.is === is) as Extract<Page, { is: K }>;
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const DEVANAGARI = /[\u0900-\u097F]/;

test('the sample month is told in these words', () => {
  assert.deepEqual(recap.pages.map((p) => Object.values(storyWords(p, recap, 'en-IN'))), [
    ['Your December so far', '₹14,260', '50 payments.\n2% less than by 26 November.'],
    ['When you spent the most', 'Saturdays, noon to 8 pm.', '₹2,429 went then, 32% of your food and shopping money.'],
    ['Where you went back', 'Swiggy, 6 orders.', '₹1,831 in all,\nabout ₹305 each time.'],
    ['Small payments, added up', '₹1,230 in small payments.', '9 payments under ₹200.\nTravel isn’t counted.'],
    ['What you skipped', '₹2,250 not spent.', 'You said no 6 times.\nThe biggest: Sunglasses, ₹799.'],
    ['Your goal', '₹9,250 of ₹22,500', 'Goa trip: 2% to 41%.', '₹7,000 from your plan,\n₹2,250 from saying no.'],
    ['Your December badge', 'The After-8 Foodie', '7 of 10 food orders\ncame after 8 pm.'],
  ]);
});

const without = (...kinds: Page['is'][]): Recap => ({ ...recap, pages: recap.pages.map((p) => (p.is === 'loyal' ? { ...p, food: false } : p)).filter((p) => !kinds.includes(p.is)) });
const scenes = (r: Recap) => r.pages.map((p) => sceneOf(p, r));

test('a scene shows only what is true, and never comes twice in a row', () => {
  assert.deepEqual(scenes(recap), ['city', 'street', 'door', 'tap', 'shop', 'bay', 'roof']);
  assert.equal(sceneOf({ ...page('danger'), from: 17 }, recap), 'dusk');
  // Nobody rides to the door for a shop that isn't a food app.
  assert.deepEqual([without(), without('leak'), without('leak', 'danger'), without('veto')].map((r) => sceneOf(r.pages.find((p) => p.is === 'loyal')!, r)), ['shop', 'city', 'street', 'shop']);
  for (const r of [without(), without('leak'), without('leak', 'danger'), without('danger'), without('veto'), without('leak', 'veto')]) scenes(r).forEach((s, i, all) => assert.notEqual(s, all[i - 1]));
  assert.deepEqual(['Goa trip', 'गोवा ट्रिप', 'Beach house', 'New phone', 'Ladakh trip', 'Goat farm'].map((goal) => sceneOf({ ...page('goal'), goal }, recap)), ['bay', 'bay', 'bay', 'city', 'city', 'city']);
});

/** Pages with other names, amounts and gaps than the sample's. */
const others = (): Page[] => {
  const [top, danger, loyal, veto, goal] = [page('headline'), page('danger'), page('loyal'), page('veto'), page('goal')];
  const long = 'Handwoven Maheshwari silk cotton dupatta';
  const badge = (who: Persona, count: number, of?: number): BadgePage => ({ is: 'badge', who, count, ...(of && { of }) });
  const hours = [[0, 12], [0, 17], [0, 20], [0, 24], [12, 17], [12, 24], [17, 20], [17, 24], [20, 24]];
  return [
    { ...top, total: 100000, count: 1, before: undefined }, { ...top, before: { total: 1, percent: 0, way: 'same' } }, { ...top, before: { total: 1, percent: 140, way: 'more' } },
    ...hours.map(([from, to], weekday) => ({ ...danger, weekday: weekday % 7, from, to, spent: 100000 })),
    { ...loyal, food: false }, { ...loyal, shop: long, spent: 100000 }, { ...loyal, shop: long, food: false },
    { ...veto, count: 1, skips: veto.skips.slice(0, 1) }, { ...veto, skips: [{ ...veto.skips[0], item: long, amount: 100000 }] }, { ...veto, skips: [{ ...veto.skips[0], item: undefined }] },
    { ...veto, count: 1, skips: [], cancelled: [{ name: 'Netflix', amount: 649 }] }, { ...veto, count: 8, cancelled: [{ name: 'Netflix', amount: 649 }, { name: 'Gym', amount: 1500 }] },
    { ...goal, goal: long }, { ...goal, fromPlan: 0, fromSkips: 100000 }, { ...goal, fromSkips: 0 }, { ...goal, was: 0.41, now: 0.414 }, { ...goal, now: 1, saved: 100000, target: 100000 },
    badge('slayer', 1), badge('slayer', 2), badge('midnight', 5, 8), badge('minimalist', 1), badge('minimalist', 4), badge('sayer', 6), badge('tracker', 50),
  ];
};

test('every page has its words, with names and amounts of any length', () => {
  const months: Recap[] = [recap, { ...recap, soFar: false, back: 1 }];
  for (const lang of LANGS) for (const r of months) for (const p of [...recap.pages, ...others()]) {
    const { name, title, counted, line } = storyWords(p, r, lang);
    const all = [name, title, counted, line].filter((x) => x !== undefined).join(' ');
    assert.doesNotMatch(all, /undefined|NaN|false|\b1 (things|days|payments|times|orders|plans|budgets)\b|\.\.|।।| {2}|\n\n/);
    assert.doesNotMatch(all, /impulse|fee/i);
    assert.ok(title && line);
    if (lang !== 'en-IN') for (const x of [name, line]) assert.match(x, DEVANAGARI);
  }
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
