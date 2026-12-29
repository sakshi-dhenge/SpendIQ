import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nextMonth } from '../brain/nextMonth.ts';
import { goalState } from './goal.ts';
import { hasGoal } from './money.ts';
import { monthsOf } from './months.ts';
import type { Category, Goal, Skip, Spend } from './types.ts';
import { keptWith, outcomeOf, whatIfOf, type About, type Change, type WhatIf } from './whatIf.ts';

type Saved = { spends: Spend[]; categories: Category[]; goal: Goal; skips: Skip[]; demoClock: string };
const people: { who: string; saved: { spendiq: string } }[] = JSON.parse(readFileSync(new URL('../../sim/samples.json', import.meta.url), 'utf8'));
const worlds = people.map((p) => { const l = JSON.parse(p.saved.spendiq).state as Saved; return { who: p.who, l, now: new Date(l.demoClock) }; });
const ABOUT: About[] = [{ names: ['Swiggy', 'Zomato'] }, { names: ['cabs'] }, { budget: 'food' }, { budget: 'shopping' }, { names: ['Netflix'] }];
const CHANGES: Change[] = [{ keep: 'half' }, { keep: 'none' }, { fewer: 3 }];
const each = (run: (w: WhatIf, where: string, world: (typeof worlds)[number]) => void) => {
  for (const world of worlds) for (const about of ABOUT) for (const change of CHANGES) {
    const w = whatIfOf(about, change, world.l, world.now, nextMonth(world.l, world.now)?.over);
    if (w) run(w, `${world.who}, ${JSON.stringify(about)}, ${JSON.stringify(change)}`, world);
  }
};
const sum = (ns: number[]) => ns.reduce((n, x) => n + x, 0);

test('what is kept goes by a usual month: half of it, all of it, or so many at their usual price', () => {
  let seen = 0;
  each((w, where, { l, now }) => {
    seen++;
    const whole = monthsOf(l.spends, now).filter((m) => m.whole).slice(0, 3).length;
    assert.ok(w.of === whole || w.of === 0, where);
    if ('fewer' in w.change) assert.equal(w.keeps, Math.round(Math.min(w.usual, w.change.fewer * w.each)), where);
    else assert.equal(w.keeps, 'keep' in w.change && w.change.keep === 'half' ? Math.round(w.usual / 2) : w.usual, where);
    assert.ok(w.payments.length > 0 && w.payments.every((p) => p.amount > 0), where);
    assert.ok(w.out.every((id) => w.payments.some((p) => p.id === id)) && new Set(w.out).size === w.out.length, where);
  });
  assert.ok(seen > 30, 'the invented people pay for most of these');
});

test('half leaves out every second payment, a few fewer exactly that many, and none all of them', () => {
  each((w, where) => {
    const n = w.payments.length;
    if ('fewer' in w.change) return assert.equal(w.out.length, Math.min(n, w.change.fewer), where);
    if ('keep' in w.change && w.change.keep === 'none') return assert.equal(w.out.length, n, where);
    assert.equal(w.out.length, Math.floor(n / 2), where);
    // Half of the payments is close to half of the money, never the small ones alone. One payment that is most of the month can't be halved by leaving others out.
    const [gone, all] = [sum(w.payments.filter((p) => w.out.includes(p.id)).map((p) => p.amount)), sum(w.payments.map((p) => p.amount))];
    if (n >= 4 && Math.max(...w.payments.map((p) => p.amount)) < all / 3) assert.ok(gone / all > 0.25 && gone / all <= 0.5, `${where}: ${gone} of ${all}`);
  });
});

test('a payment more left out never keeps less, none keeps nothing, and all of them the whole habit', () => {
  each((w, where) => {
    assert.equal(keptWith(w, w.out), w.keeps, where);
    // Half of a single payment can't be drawn, so there the answer stands with nothing left out.
    if (w.out.length) assert.equal(keptWith(w, []), 0, where);
    // Three fewer of something paid once this month is still three at their usual price.
    if (w.out.length < w.payments.length) assert.equal(keptWith(w, w.payments.map((p) => p.id)), w.usual, where);
    let [out, before] = [[...w.out], w.keeps];
    for (const p of w.payments.filter((x) => !w.out.includes(x.id))) {
      out = [...out, p.id];
      const kept = keptWith(w, out);
      assert.ok(kept >= before && kept <= w.usual, `${where}: ${before} then ${kept}`);
      before = kept;
    }
  });
});

test('the goal comes sooner by what is kept, starts from the day its plan says, and a month that is short has no date', () => {
  let [dated, short] = [0, 0];
  each((w, where, { l, now }) => {
    const o = outcomeOf(w, w.keeps);
    if (w.short) { short++; assert.equal(o.goal, undefined, where); assert.deepEqual(o.short, { was: w.short, now: Math.max(0, w.short - w.keeps) }, where); return; }
    if (!hasGoal(l.goal)) return assert.equal(o.year, w.keeps * 12, where);
    const g = goalState(l, now);
    // Nothing can be put by yet, so there is no day to bring closer.
    if (!g.arrivesOn) return assert.equal(o.goal, undefined, where);
    dated++;
    assert.equal(+o.goal!.was, +g.arrivesOn!, where);
    assert.equal(+outcomeOf(w, 0).goal!.on, +g.arrivesOn!, where);
    assert.ok(o.goal!.on <= o.goal!.was && o.goal!.sooner === Math.round((+o.goal!.was - +o.goal!.on) / 86_400_000), where);
    // Twice the money never arrives later.
    assert.ok(outcomeOf(w, w.keeps * 2).goal!.on <= o.goal!.on, where);
  });
  assert.ok(dated > 10 && short > 2, `${dated} with a date, ${short} short`);
});

test('the limit for next month is what a usual month takes less what is kept, in hundreds, and never above their own', () => {
  let limits = 0;
  each((w, where) => {
    const { limit } = outcomeOf(w, w.keeps);
    if (limit === undefined) return;
    limits++;
    assert.ok(w.budget && limit % 100 === 0 && limit > 0 && limit < w.budget.was && limit <= w.budget.usual - w.keeps, where);
  });
  assert.ok(limits > 5);
});

test('money put by with no habit named has no payments, and still moves the day', () => {
  const { l, now } = worlds[0];
  const w = whatIfOf({}, { extra: 2000 }, l, now)!;
  assert.deepEqual([w.payments.length, w.out.length, w.keeps], [0, 0, 2000]);
  assert.ok(outcomeOf(w, w.keeps).goal!.sooner > 7);
  assert.equal(whatIfOf({ names: ['Zoravia Unheard'] }, { keep: 'half' }, l, now), undefined);
});
