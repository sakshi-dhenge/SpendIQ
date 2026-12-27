import assert from 'node:assert/strict';
import { test } from 'node:test';
import { night } from '../ui/tokens.ts';
import { BARS, barShape, barsPerPart, blocks, type StripMode } from './strip.ts';

const all = (s: StripMode, width = 300) => Array.from({ length: BARS }, (_, i) => barShape(s, i, width));

test('every number of days fills the card edge to edge, with no bar outside it', () => {
  for (let days = 1; days <= 31; days++) {
    const b = all({ m: 'days', days, gone: 0, low: false, slim: false });
    assert.equal(b[0].x, 0);
    assert.ok(Math.abs(b[BARS - 1].x + b[BARS - 1].w - 300) < 0.01, `${days} days`);
    assert.ok(b.every((x, i) => x.w > 0 && (!i || x.x > b[i - 1].x)), `${days} days`);
    assert.equal(b.filter((x) => x.left > 0).length, days);
  }
});

test('a purchase darkens its own share of the days', () => {
  const lit = (gone: number) => all({ m: 'days', days: 6, gone, low: true, slim: false }).filter((x) => x.colour === night.low).length;
  assert.deepEqual([lit(0), lit(3), lit(500 / 140), lit(6)], [36, 18, 15, 0]);
});

test('the days shown never run past the end of the month', () => {
  assert.deepEqual([blocks(6, 3.6), blocks(1, 1), blocks(31, 2), blocks(31, 15), blocks(20, 20)], [6, 1, 7, 16, 20]);
});

test('even a small skip is seen on the goal', () => {
  const fresh = (add: number) => all({ m: 'goal', base: 0.41, add }).filter((x) => x.colour === night.saved).length;
  assert.equal(fresh(0.002), 1);
  assert.ok(fresh(0.2) > 5);
});

test('the parts of a month share every bar, fill the card, and even a small one is seen', () => {
  const parts = [1850, 12000, 10825, 30325].map((v) => ({ v, colour: '#fff' }));
  assert.equal(barsPerPart(parts).reduce((a, b) => a + b, 0), BARS);
  assert.ok(barsPerPart(parts).every((n) => n >= 1));
  const b = all({ m: 'split', parts });
  assert.ok(Math.abs(b[BARS - 1].x + b[BARS - 1].w - 300) < 0.01);
  assert.equal(b.filter((x) => x.left > 0).length, parts.length);
});
