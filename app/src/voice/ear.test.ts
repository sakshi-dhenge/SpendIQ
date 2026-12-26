import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createEar } from './ear.ts';

const STEP = 80;
/** Plays [loudness, for how long] pairs and says what the ear decided, and when. */
function play(...parts: [db: number, ms: number][]) {
  const ear = createEar();
  let ms = 0;
  for (const [db, length] of parts)
    for (const end = ms + length; ms < end; ) {
      ms += STEP;
      const h = ear.hear(db + (ms % 3) - 1, ms);
      if (h !== 'more') return { h, ms };
    }
  return { h: 'more', ms };
}

test('a sentence ends about a second and a half after the last word', () => {
  const r = play([-50, 600], [-18, 1600], [-50, 3000]);
  assert.equal(r.h, 'done');
  assert.ok(r.ms > 3600 && r.ms < 4000, `${r.ms}`);
});

test('a pause to remember the price does not cut anyone off', () => {
  assert.equal(play([-50, 400], [-20, 900], [-50, 1200], [-20, 900]).h, 'more');
});

test('silence gives up, and a cough is not a sentence', () => {
  assert.deepEqual(play([-55, 9000]).h, 'nothing');
  assert.equal(play([-55, 1000], [-15, 160], [-55, 8000]).h, 'nothing');
});

test('it still hears the end of a sentence in a noisy room or from a soft voice', () => {
  assert.equal(play([-34, 800], [-12, 1500], [-34, 3000]).h, 'done');
  assert.equal(play([-58, 800], [-38, 1500], [-58, 3000]).h, 'done');
});

test('it never listens for longer than 20 seconds', () => {
  const r = play([-15, 40_000]);
  assert.deepEqual([r.h, r.ms], ['done', 20_000]);
});
