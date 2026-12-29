import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Tone } from '../ui/tokens.ts';
import { BARS, barShape, barsPerPart, type StripMode } from './strip.ts';

const all = (s: StripMode, width = 300) => Array.from({ length: BARS }, (_, i) => barShape(s, i, width));

const shown = (left: number, take: number, limit = 6000) => {
  const colours = all({ m: 'left', left: left / limit, take: take / limit, slim: false }).map((x) => x.colour);
  return ['spent', 'low', 'left'].map((c) => colours.filter((x) => x === c).length);
};

test('the budget is spent, then what this takes, then what stays', () => {
  assert.deepEqual(shown(840, 500), [31, 3, 2]);
  const colours = all({ m: 'left', left: 0.5, take: 0.25, slim: true }).map((x) => x.colour);
  assert.deepEqual([colours[0], colours[17], colours[18], colours[26], colours[27], colours[35]], ['spent', 'spent', 'low', 'low', 'left', 'left']);
});

test('a small purchase always shows, and so does the little that stays', () => {
  assert.deepEqual(shown(5000, 10), [6, 1, 29]);
  assert.deepEqual(shown(840, 830), [31, 4, 1]);
  assert.deepEqual(shown(0, 50), [35, 1, 0]);
  assert.deepEqual(shown(840, 5000), [31, 5, 0]);
});

test('once over, only what lies past the budget is red', () => {
  const colours = all({ m: 'left', left: 0.25, take: 0, slim: true, lit: 'over' }).map((x) => x.colour);
  assert.deepEqual([colours.filter((x) => x === 'spent').length, colours.filter((x) => x === 'over').length, colours[35]], [27, 9, 'over']);
});

test('naming a purchase never moves what is already spent', () => {
  for (let left = 0; left <= 6000; left += 170) for (const take of [10, 400, 3000]) if (left) assert.equal(shown(left, take)[0], shown(left, 0)[0]);
});

test('a budget is one solid bar: nothing between its bars but the small gap where a part begins', () => {
  for (const mode of [{ m: 'left', left: 0.14, take: 0.08, slim: false }, { m: 'left', left: 0.03, take: 0, slim: true, lit: 'over' }, { m: 'split', parts: [{ v: 9000, colour: 'quiet' }, { v: 60, colour: 'saved' }, { v: 4000, colour: 'ink' }] }] as StripMode[]) {
    const bars = all(mode);
    bars.slice(1).forEach((b, k) => {
      const gap = b.x - (bars[k].x + bars[k].w);
      assert.ok(b.colour === bars[k].colour ? gap <= 0 : Math.abs(gap - 2) < 0.01, `${mode.m} ${k} ${gap}`);
    });
    assert.ok(Math.abs(bars[35].x + bars[35].w - 300) < 0.01);
  }
});

test('even a small skip is seen on the goal', () => {
  const fresh = (add: number) => all({ m: 'goal', base: 0.41, add }).filter((x) => x.colour === 'saved').length;
  assert.equal(fresh(0.002), 1);
  assert.ok(fresh(0.2) > 5);
});

test('the parts of a month share every bar, fill the card, and even a small one is seen', () => {
  const jobs: (keyof Tone)[] = ['quiet', 'sub', 'saved', 'ink'];
  const parts = [1850, 12000, 10825, 30325].map((v, i) => ({ v, colour: jobs[i] }));
  assert.equal(barsPerPart(parts).reduce((a, b) => a + b, 0), BARS);
  assert.ok(barsPerPart(parts).every((n) => n >= 1));
  const b = all({ m: 'split', parts });
  assert.ok(Math.abs(b[BARS - 1].x + b[BARS - 1].w - 300) < 0.01);
  assert.deepEqual([...new Set(b.map((x) => x.colour))], parts.map((x) => x.colour));
});
