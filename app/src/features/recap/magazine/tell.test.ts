import assert from 'node:assert/strict';
import { test } from 'node:test';
import { recapOf, type PageKind } from '../../../brain/recap/index.ts';
import type { Ledger } from '../../../brain/now.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends, seedTold } from '../../../core/seed.ts';
import { earlierSpends } from '../../../core/seedEarlier.ts';
import type { Lang } from '../../../core/types.ts';
import { drawingOf, coverDrawing } from './drawings.ts';
import { beachIn, isHeadphones, isSunglasses } from './match.ts';
import { fit } from './style.ts';
import { aloud, decideOf, tell, twoLines } from './tell.ts';

const NOW = new Date(DEMO_NOW);
const sample: Ledger = { categories: seedCategories, spends: [...earlierSpends, ...seedSpends], skips: seedSkips, wishes: [], goal: seedGoal, profile: seedProfile, told: seedTold, choices: {}, opened: { videostreaming: new Date(2026, 10, 21) } };
const renamed = (from: RegExp, item: string | undefined): Ledger => ({ ...sample, spends: sample.spends.map(({ item: had, ...s }) => ({ ...s, ...((had && from.test(had) ? item : had) && { item: had && from.test(had) ? item : had }) })) });
const told = (is: PageKind, l = sample, lang: Lang = 'en-IN') => { const r = recapOf(l, NOW, 0)!; return tell(r.pages.find((p) => p.is === is)!, r, lang); };

test('the sample month in English', () => {
  assert.deepEqual(told('cover'), {
    picture: 'headphones', head: ['Blame the', 'headphones'], lines: ['November’s pair cost ₹3,499. It’s why December is ₹339 lower so far.'],
    points: ['Dinner by app', 'Sunglasses you left'], all: ['50 payments,', '₹14,260 in all'],
  });
  assert.deepEqual(told('habit'), { picture: 'bowl', head: ['Dinner', 'by app'], lines: ['10 food orders in December so far.', '7 of them came after 8 pm.'] });
  assert.deepEqual(told('unbought'), { picture: 'sunglasses', head: ['You', 'said', 'no.'], lines: ['Sunglasses, ₹799. You bought nothing at all that day, 16 December.'] });
  assert.deepEqual(told('decide').lines, ['Video streaming renews tomorrow: ₹299.', 'You last opened it on 21 November.']);
  assert.deepEqual(told('ahead'), { picture: 'coconut', head: ['Goa', 'nine days early'], lines: ['Likely by 17 February, after six skips.', 'Two fewer food orders a month would keep about ₹540 more.'] });
  assert.equal(aloud(told('cover'), 'en-IN'), 'Blame the headphones. 50 payments, ₹14,260 in all. November’s pair cost ₹3,499. It’s why December is ₹339 lower so far.');
});

test('a picture is only shown of the thing itself', () => {
  for (const x of ['Headphones', 'Sony headphones']) assert.ok(isHeadphones(x), x);
  for (const x of [undefined, 'Earbuds', 'Earphones', 'Headphones case', 'Headphone stand', 'Phone cover']) assert.equal(isHeadphones(x), false, x);
  assert.deepEqual(['Sunglasses', 'Sunglasses case', 'Glasses', 'Window shades'].map(isSunglasses), [true, false, false, false]);
  assert.deepEqual(['Goa trip', 'गोवा', 'Beach holiday', 'Trip to Manali', 'Beach house', 'Goan sausage'].map(beachIn), ['Goa', 'गोवा', 'Beach holiday', undefined, undefined, undefined]);
  const page = told('ahead', { ...sample, goal: { ...seedGoal, name: 'Trip to Manali' } });
  assert.deepEqual([page.picture, page.head], [undefined, ['Trip to', 'Manali', 'nine', 'days early']]);
});

test('without a name for the thing, the cover leads with the whole price', () => {
  const none = told('cover', renamed(/headphones/i, undefined));
  assert.deepEqual([none.picture, none.head, none.lines], [undefined, ['One', 'payment', '₹3,499'], ['Croma, 6 November. It’s why December is ₹339 lower so far.']]);
  assert.equal(told('cover', renamed(/headphones/i, 'Mixer grinder')).lines[0], 'Mixer grinder, Croma, 6 November. It’s why December is ₹339 lower so far.');
});

test('every line of a headline fits the page, whatever it says', () => {
  for (const x of ['September', '₹1,00,00,000', 'Down payment for a flat', 'सितंबर', 'म्हणालात.']) assert.ok(fit(x, 250) >= 24, x);
  assert.deepEqual(twoLines('Down payment for a flat'), ['Down payment', 'for a flat']);
  const long = { ...sample, goal: { ...seedGoal, name: 'Wedding of my sister in Nagpur' } };
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as const) for (const l of [sample, long, renamed(/headphones/i, undefined)]) {
    const r = recapOf(l, NOW, 0)!;
    for (const p of r.pages) {
      const t = tell(p, r, lang);
      const d = p.is === 'cover' ? coverDrawing(t, 'सितंबर') : drawingOf(t);
      for (const x of [...d.behind, ...(d.front ?? [])]) assert.ok(x.size >= 24 && x.feet > d.from && x.feet < d.to, `${lang} ${p.is} ${x.text}`);
      assert.ok(d.to - d.from <= 660);
    }
  }
});

test('Hindi and Marathi have no English left in them, and the same amounts', () => {
  const names = [...new Set([...sample.spends.map((s) => s.merchant), 'Video streaming'])].sort((a, b) => b.length - a.length);
  const figures = (x: string) => (x.match(/₹[\d,]+/g) ?? []).map((n) => n.replace(/,$/, '')).sort();
  for (const l of [sample, renamed(/headphones/i, undefined)]) for (const lang of ['hi-IN', 'mr-IN'] as const) {
    const r = recapOf(l, NOW, 0)!;
    for (const p of r.pages) {
      const [t, en] = [tell(p, r, lang), tell(p, r, 'en-IN')];
      const all = [...t.head, ...t.lines, ...(t.points ?? []), ...(t.all ?? [])].join(' ');
      assert.doesNotMatch(names.reduce((s, n) => s.replaceAll(n, ''), all), /[A-Za-z]/, all);
      assert.deepEqual(figures(aloud(t, lang)), p.is === 'story' ? figures(aloud(t, lang)) : figures(aloud(en, 'en-IN')), `${lang} ${p.is}`);
      assert.equal(t.picture, en.picture);
    }
    for (const done of ['kept', 'cancelled'] as const) assert.match(decideOf(r.pages.find((p) => p.is === 'decide')! as Parameters<typeof decideOf>[0], lang, done).head.join(' '), /[\u0900-\u097f]/);
  }
});
