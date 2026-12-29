import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../core/seed.ts';
import { earlierSpends } from '../core/seedEarlier.ts';
import { rupees } from '../core/format.ts';
import { waysCopy, wayWords } from '../i18n/ways.ts';
import { planNudges } from '../nudges/plan.ts';
import { knownOf } from './know.ts';
import { homeCards, type Ledger } from './now.ts';
import type { Kind } from '../core/merchants.ts';
import { chosenIn, fewerAMonth, habitsOf } from './habits.ts';
import { wayKey, waysAnswer, waysOf, waysTotal } from './ways.ts';

const NOW = new Date(DEMO_NOW);
const l: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, goal: seedGoal, profile: seedProfile, wishes: [], choices: {} } as unknown as Ledger;

test('what leaves tomorrow comes first, then what keeps most, and the sum is their sum', () => {
  const ways = waysOf(l, NOW);
  assert.deepEqual(ways.map((w) => [w.kind, w.saves]), [['plan', 299], ['habit', 1040], ['habit', 900], ['habit', 680], ['cabs', 320]]);
  assert.equal(waysTotal(ways), 3239);
  assert.deepEqual(ways.map((w) => wayWords(w, 'en-IN')), [
    { title: 'Stop Video streaming', why: 'Renews tomorrow. Only if you no longer use it.' },
    { title: 'One fewer food order a week', why: '10 in December, usually about ₹260' },
    { title: 'One fewer online order a month', why: '3 in December, usually about ₹900' },
    { title: 'One fewer meal out a week', why: '10 in December, usually about ₹170' },
    { title: 'Metro for two cab rides', why: '5 in December, about ₹220 each. Metro is about ₹60.' },
  ]);
});

test('the right card takes the place of the metro, and is told where it counts', () => {
  const ways = waysOf({ ...l, told: seedTold }, NOW);
  assert.deepEqual(ways.map((w) => [w.kind, w.saves]), [['plan', 299], ['habit', 1040], ['habit', 900], ['habit', 680], ['card', 310]]);
  assert.deepEqual(wayWords(ways[4], 'en-IN'), { title: 'Use SBI Cashback online', why: '₹6,251 went another way in December.' });
  for (const lang of ['hi-IN', 'mr-IN'] as const) assert.doesNotMatch(Object.values(wayWords(ways[4], lang)).join(), /undefined|NaN/);
});

test('"See them" opens as many payments as the line above it counted', () => {
  const seen = waysOf(l, NOW).filter((w) => w.kind === 'habit' || w.kind === 'cabs');
  assert.ok(seen.length);
  for (const w of seen) assert.equal(chosenIn(l, NOW, new URLSearchParams(w.go.split('?')[1]).get('kind') as Kind).length, w.facts.count, w.id);
});

test('the usual amount beside a habit, times how many fewer, is what it keeps', () => {
  for (const w of waysOf(l, NOW).filter((x) => x.kind === 'habit')) {
    const [, each] = /about ₹([\d,]+)$/.exec(wayWords(w, 'en-IN').why)!;
    assert.equal(Number(each.replace(',', '')) * w.fewer!, w.saves, w.id);
  }
});

test('put aside is gone till the month ends, and silenced stays gone', () => {
  assert.deepEqual(waysOf({ ...l, said: { [wayKey('orders', NOW)]: '2026-12-26' } }, NOW).map((w) => w.id), ['plan:videostreaming', 'habit:online', 'habit:eating_out', 'cabs']);
  assert.deepEqual(waysOf({ ...l, quiet: ['food'] }, NOW).map((w) => w.id), ['plan:videostreaming', 'habit:online', 'cabs']);
  assert.notEqual(wayKey('orders', NOW), wayKey('orders', new Date(2027, 0, 2)));
});

test('in the first days of a month the one before it speaks, and is named', () => {
  const ways = waysOf(l, new Date(2027, 0, 3, 10));
  const orders = ways.find((w) => w.id === 'orders')!;
  assert.match(wayWords(orders, 'en-IN').why, /in December/);
  // By the middle of a month without orders the habit is over.
  assert.equal(waysOf(l, new Date(2027, 0, 15, 10)).some((w) => w.id === 'orders'), false);
});

test('the coach says the same sum as the page, and nothing when there is nothing', () => {
  const a = waysAnswer(l, NOW, 'en-IN')!;
  assert.deepEqual([a.headline, a.after, a.open], ['₹3,239', waysCopy['en-IN'].keep, '/ways']);
  assert.deepEqual(a.ways!.map((w) => `${w.title}: ${rupees(w.saves)}`), ['Stop Video streaming: ₹299', 'One fewer food order a week: ₹1,040', 'One fewer online order a month: ₹900', 'One fewer meal out a week: ₹680', 'Metro for two cab rides: ₹320']);
  assert.equal(waysAnswer({ ...l, spends: [] }, NOW, 'en-IN'), undefined);
});

test('the change is never more than half of what they do now, and a single dear buy is no habit', () => {
  const eat = (n: number, amount: number) => Array.from({ length: n }, (_, i) => ({ id: `e${i}-${amount}`, at: new Date(2026, 11, 1 + (i % 25), 13).toISOString(), merchant: 'McDonalds', amount, categoryId: 'food', source: 'sms' as const }));
  const of = (spends: ReturnType<typeof eat>) => habitsOf({ ...l, spends: [...earlierSpends.filter((s) => s.categoryId !== 'food'), ...spends] } as Ledger, NOW).find((h) => h.of === 'eating_out');
  for (const n of [3, 4, 5, 9, 15, 24]) { const h = of(eat(n, 400)); assert.ok(h && fewerAMonth(h) <= Math.max(1, (n * 30) / 26 / 2), `${n} meals`); assert.equal(h.saves, fewerAMonth(h) * 400); }
  assert.equal(of(eat(3, 60)), undefined, 'three cups of tea are nobody’s problem');
  assert.equal(of([...eat(4, 400), ...eat(1, 9000)])?.each, 400);
});

test('a month that is over says which budget did it, and a budget that is over says its two sums', async () => {
  const { answer } = await import('../core/ask.ts');
  const spends = [...l.spends, { id: 'big', at: new Date(2026, 11, 20, 12).toISOString(), merchant: 'Croma', amount: 60_000, categoryId: 'shopping', source: 'sms' as const }];
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const route of [{ kind: 'left' }, { kind: 'category_left', categoryId: 'shopping' }] as const) {
    const a = answer(route, { ...l, spends }, NOW, lang);
    assert.match(a.text, /₹/, `${lang} ${route.kind}`);
    assert.doesNotMatch(a.text, /undefined|NaN/);
  }
  assert.match(answer({ kind: 'left' }, { ...l, spends }, NOW, 'en-IN').text, /^Shopping is furthest over, by ₹/);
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
  assert.doesNotMatch(waysAnswer(own, NOW, 'en-IN')!.ways!.map((w) => w.title).join(), /Stop/);
  assert.equal([homeCards(own, NOW).lead, ...homeCards(own, NOW).also].some((k) => k?.charge), false);
  // Home still says that the money leaves, and never that it renews.
  assert.ok(knownOf(own, NOW).some((k) => k.title === 'KAMALA PG OWNER goes out tomorrow'));
  assert.equal(planNudges(own, new Date(2026, 11, 26, 9)).some((n) => /KAMALA|stop/i.test(n.title + n.body)), false);
  // A subscription we recognise is still offered.
  const netflix = waysOf({ ...own, spends: [...spends, ...monthly('NETFLIX', 649)] }, NOW).find((w) => w.kind === 'plan');
  assert.deepEqual([netflix?.about, netflix?.saves], ['Netflix', 649]);
});
test('two plans of one kind are counted once: the one that renews tomorrow speaks, and not the pair as well', () => {
  const family = JSON.parse(JSON.parse(readFileSync(new URL('../../public/people/family.json', import.meta.url), 'utf8')).spendiq).state;
  const ways = waysOf({ choices: {}, wishes: [], ...family } as unknown as Ledger, NOW);
  assert.deepEqual(ways.filter((w) => ['plan', 'twice'].includes(w.kind)).map((w) => [w.kind, w.about, w.saves]), [['plan', 'Netflix', 199]]);
  // Ten days earlier nothing renews at once, and the pair speaks for both.
  const pair = waysOf({ choices: {}, wishes: [], ...family } as unknown as Ledger, new Date('2026-12-20T20:00:00'));
  assert.deepEqual(pair.filter((w) => ['plan', 'twice'].includes(w.kind)).map((w) => w.kind), ['twice']);
});
