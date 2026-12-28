import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { bookOf } from '../core/book.ts';
import { monthsOf } from '../core/months.ts';
import type { Lang } from '../core/types.ts';
import { planNudges } from '../nudges/plan.ts';
import type { Ledger } from './now.ts';
import { lineHolds, storyOf } from './story.ts';

// Five invented people, each with three months of payments.
const people: { who: string; saved: { spendiq: string } }[] = JSON.parse(readFileSync(new URL('../../sim/samples.json', import.meta.url), 'utf8'));
const LANGS: Lang[] = ['en-IN', 'hi-IN', 'mr-IN'];
const amounts = (line: string) => [...line.matchAll(/₹([\d,]+)/g)].map((m) => Number(m[1].replace(/,/g, '')));

for (const person of people) test(`the story of ${person.who} is true to their payments`, () => {
  const l = JSON.parse(person.saved.spendiq).state as Ledger & { demoClock: string };
  const now = new Date(l.demoClock);
  const { byId } = bookOf(l.spends);
  for (const back of [0, 1]) {
    const months = monthsOf(l.spends, now);
    const en = storyOf(l, now, back, 'en-IN')!;
    assert.ok(en.parts.length >= 3 && en.parts.length <= 5, `${en.parts.length} parts`);
    assert.deepEqual(en.parts.map((p) => p.is), ['all', 'where', 'changed', 'unseen', 'next'].filter((is) => en.parts.some((p) => p.is === is)));
    // The first sentence says what Home says of that month, and its picture holds every payment of it once.
    const first = en.parts[0].picture.lanes[0].groups.flatMap((g) => g.marks.flatMap((m) => m.ids));
    assert.equal(amounts(en.parts[0].line)[0], Math.round(months[back].spent));
    assert.equal(new Set(first).size, first.length);
    assert.equal(Math.round(first.reduce((n, id) => n + byId.get(id)!.s.amount, 0)), Math.round(months[back].spent));
    for (const part of en.parts) {
      const ids = part.picture.lanes.flatMap((x) => x.groups.flatMap((g) => g.marks.flatMap((m) => m.ids)));
      assert.ok(ids.length && ids.every((id) => byId.has(id)), `${part.is} draws payments that exist`);
      // Two months side by side need no colour when the sentence gives no reason for the difference.
      if (part.is !== 'changed' || /₹.*₹/.test(part.line)) assert.ok(part.picture.lanes.some((x) => x.groups.some((g) => g.tone !== 'rest' && g.marks.length)), `${part.is} has something in colour`);
      else assert.ok(part.picture.lanes.every((x) => x.groups.every((g) => g.tone === 'rest')), 'no reason, nothing picked out');
      assert.doesNotMatch(part.line, /undefined|NaN|₹0\b|\bperson_|  /);
    }
    // Where it went names parts of that month, and never more than the whole.
    const where = en.parts.find((p) => p.is === 'where')!;
    assert.ok(amounts(where.line)[0] <= months[back].spent);
    // It leads with what they chose. What goes every month, such as rent, is named after it and drawn apart.
    const groups = where.picture.lanes[0].groups;
    const paid = (g?: (typeof groups)[number]) => Math.round((g?.marks ?? []).flatMap((m) => m.ids).reduce((n, id) => n + byId.get(id)!.s.amount, 0));
    const fixed = groups.find((g) => g.key === 'monthly');
    assert.equal(amounts(where.line)[0], paid(groups[0]));
    assert.equal(amounts(where.line)[1] ?? 0, paid(fixed));
    assert.equal(groups.reduce((n, g) => n + paid(g), 0), Math.round(months[back].spent));
    assert.ok(groups[0].key !== 'monthly');
    if (/Salaried|Freelancer/.test(person.who)) assert.ok(fixed && !/^Money to people/.test(where.line), where.line);
    // Every language tells the same story with the same amounts.
    for (const lang of LANGS) {
      const told = storyOf(l, now, back, lang)!;
      assert.deepEqual(told.parts.map((p) => [p.is, amounts(p.line)]), en.parts.map((p) => [p.is, amounts(p.line)]), lang);
      if (lang !== 'en-IN') for (const p of told.parts) assert.match(p.line, /[\u0900-\u097F]/);
    }
  }
  // On the first of the next month the planner brings it once, and it opens the month that ended.
  const plan = planNudges({ ...l, profile: { ...l.profile, lang: 'en-IN' } }, new Date(2026, 11, 28, 12), []);
  const told = plan.filter((n) => n.about.startsWith('story-'));
  assert.deepEqual(told.map((n) => [n.about, n.route, n.when.getDate(), n.title]), [['story-2026-12', '/story?back=1', 1, 'Your December, in 30 seconds']]);
  assert.ok(!plan.some((n) => n !== told[0] && Math.abs(n.when.getTime() - told[0].when.getTime()) < 86_400_000 && /^(month-|debit-|budget-)/.test(n.about)), 'nothing else of ours comes that day');
});

test('a month with too little in it has no story', () => {
  const l = JSON.parse(people[0].saved.spendiq).state as Ledger & { demoClock: string };
  const now = new Date(l.demoClock);
  assert.equal(storyOf({ ...l, spends: l.spends.slice(0, 5) }, now, 0, 'en-IN'), undefined);
  assert.equal(storyOf(l, now, 9, 'en-IN'), undefined);
});

test('a warmer line stands only when it says nothing the phone’s sentence didn’t', () => {
  const own = 'So far in December, 95 payments have come to ₹56,828.';
  const ok = (got: string, lang: Lang = 'en-IN', mine = own, names: string[] = ['Swiggy', 'Asha Demo']) => lineHolds(mine, got, lang, names);
  assert.ok(ok('December so far: 95 payments, and together they come to ₹56,828.'));
  assert.ok(ok('You’ve made 95 payments so far in December, ₹56,828 in all. I’m with you.'));
  // A number that wasn’t there, in digits or by a word that makes one.
  assert.ok(!ok('So far in December, 96 payments have come to ₹56,828.'));
  assert.ok(!ok('In December, 95 payments came to ₹56,828, about ₹600 each.'));
  assert.ok(!ok('In December, 95 payments came to ₹56,828, double of last time.'));
  // The amount left out, a new name, a tag, an exclamation, the wrong language, too long or too short.
  assert.ok(!ok('So far in December you have made 95 payments in all.'));
  assert.ok(!ok('So far in December, 95 payments came to ₹56,828, mostly Swiggy.'));
  assert.ok(!ok('So far in December, 95 payments came to ₹56,828, said Rohan.'));
  assert.ok(!ok('So far in December, person_1 got 95 payments, ₹56,828.'));
  assert.ok(!ok('Wow, 95 payments in December came to ₹56,828!'));
  assert.ok(!ok('दिसंबर में अब तक 95 पेमेंट हुए, कुल ₹56,828।'));
  assert.ok(!ok('95, ₹56,828.'));
  assert.ok(!ok(`${'So far in December it is like this, '.repeat(5)} 95 payments came to ₹56,828.`));
  const hi = 'दिसंबर में अब तक 95 पेमेंट हुए, कुल ₹56,828।';
  assert.ok(ok('देखिए, दिसंबर में अब तक आपके 95 पेमेंट हुए हैं, कुल ₹56,828 के।', 'hi-IN', hi));
  assert.ok(!ok('देखिए, दिसंबर में अब तक 95 पेमेंट हुए, कुल ₹56,828, ज़्यादातर Swiggy पर।', 'hi-IN', hi));
  assert.ok(!ok('दिसंबर में अब तक 95 पेमेंट हुए, कुल ₹56,828, यानी पिछली बार से दुगुना।', 'hi-IN', hi));
  // A name that the sentence has may be said again, and Devanagari digits are still digits.
  const named = 'Swiggy पर 12 बार पेमेंट हुआ, कुल ₹3,400।';
  assert.ok(ok('इस महीने Swiggy पर 12 बार पेमेंट हुआ है, कुल ₹3,400 का।', 'hi-IN', named));
  assert.ok(!ok('इस महीने Swiggy पर १३ बार पेमेंट हुआ है, कुल ₹3,400 का।', 'hi-IN', named));
});
