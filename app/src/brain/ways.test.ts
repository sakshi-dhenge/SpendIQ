import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { waysCopy, wayWords } from '../i18n/ways.ts';
import { planNudges } from '../nudges/plan.ts';
import { knownOf } from './know.ts';
import { homeCards, type Ledger } from './now.ts';
import { wayKey, waysAnswer, waysOf, waysTotal } from './ways.ts';

const NOW = new Date(DEMO_NOW);
const l: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: seedProfile, wishes: [], choices: {} } as unknown as Ledger;

test('what leaves tomorrow comes first, then what keeps most, and the sum is their sum', () => {
  const ways = waysOf(l, NOW);
  assert.deepEqual(ways.map((w) => [w.kind, w.saves]), [['plan', 299], ['orders', 540], ['cabs', 320]]);
  assert.equal(waysTotal(ways), 1159);
  assert.deepEqual(ways.map((w) => wayWords(w, 'en-IN')), [
    { title: 'Stop Video streaming', why: 'Renews tomorrow. Only if you no longer use it.' },
    { title: 'Two fewer food orders', why: '10 in December, ₹2,731. About ₹176 was platform fees.' },
    { title: 'Metro for two cab rides', why: '5 in December, about ₹220 each. Metro is about ₹60.' },
  ]);
});

test('the right card takes the place of the metro, and is told where it counts', () => {
  const ways = waysOf({ ...l, told: seedTold }, NOW);
  assert.deepEqual(ways.map((w) => [w.kind, w.saves]), [['plan', 299], ['orders', 540], ['card', 310]]);
  assert.deepEqual(wayWords(ways[2], 'en-IN'), { title: 'Use SBI Cashback online', why: '₹6,251 went another way in December.' });
  for (const lang of ['hi-IN', 'mr-IN'] as const) assert.doesNotMatch(Object.values(wayWords(ways[2], lang)).join(), /undefined|NaN/);
});

test('put aside is gone till the month ends, and silenced stays gone', () => {
  assert.deepEqual(waysOf({ ...l, said: { [wayKey('orders', NOW)]: '2026-12-26' } }, NOW).map((w) => w.kind), ['plan', 'cabs']);
  assert.deepEqual(waysOf({ ...l, quiet: ['food'] }, NOW).map((w) => w.kind), ['plan', 'cabs']);
  assert.notEqual(wayKey('orders', NOW), wayKey('orders', new Date(2027, 0, 2)));
});

test('in the first days of a month the one before it speaks, and is named', () => {
  const ways = waysOf(l, new Date(2027, 0, 3, 10));
  const orders = ways.find((w) => w.kind === 'orders')!;
  assert.match(wayWords(orders, 'en-IN').why, /in December/);
  // By the middle of a month without orders the habit is over.
  assert.equal(waysOf(l, new Date(2027, 0, 15, 10)).some((w) => w.kind === 'orders'), false);
});

test('the coach says the same sum as the page, and nothing when there is nothing', () => {
  const a = waysAnswer(l, NOW, 'en-IN')!;
  assert.deepEqual([a.headline, a.after, a.open], ['₹1,159', waysCopy['en-IN'].keep, '/ways']);
  assert.deepEqual(a.lines, ['Stop Video streaming: ₹299', 'Two fewer food orders: ₹540', 'Metro for two cab rides: ₹320']);
  assert.equal(waysAnswer({ ...l, spends: [] }, NOW, 'en-IN'), undefined);
});

test('every way has words in three languages', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const w of waysOf(l, NOW)) {
    const { title, why } = wayWords(w, lang);
    assert.ok(title && why && !/undefined|NaN/.test(title + why));
  }
});

test('nobody is told to stop paying a landlord, their help or a payee we don’t know', () => {
  const monthly = (merchant: string, amount: number, day = 27) => [9, 10, 11].map((m) => ({ id: `${merchant}${m}`, at: new Date(2026, m - 1, day, 9).toISOString(), merchant, amount, categoryId: 'other', source: 'sms' as const }));
  const spends = [...seedSpends.filter((s) => !s.repeats), ...monthly('KAMALA PG OWNER', 5500), ...monthly('KAMLA BAI', 2500), ...monthly('QZX TRADERS', 900)];
  const own = { ...l, spends };
  assert.equal(waysOf(own, NOW).some((w) => w.kind === 'plan'), false);
  assert.doesNotMatch(waysAnswer(own, NOW, 'en-IN')!.lines!.join(), /Stop/);
  assert.equal([homeCards(own, NOW).lead, ...homeCards(own, NOW).also].some((k) => k?.charge), false);
  // Home still says that the money leaves, and never that it renews.
  assert.ok(knownOf(own, NOW).some((k) => k.title === 'KAMALA PG OWNER goes out tomorrow'));
  assert.equal(planNudges(own, new Date(2026, 11, 26, 9)).some((n) => /KAMALA|stop/i.test(n.title + n.body)), false);
  // A subscription we recognise is still offered.
  const netflix = waysOf({ ...own, spends: [...spends, ...monthly('NETFLIX', 649)] }, NOW).find((w) => w.kind === 'plan');
  assert.deepEqual([netflix?.about, netflix?.saves], ['Netflix', 649]);
});
