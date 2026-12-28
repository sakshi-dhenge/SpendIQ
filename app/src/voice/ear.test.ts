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

/** How long after the last word it ended the turn. */
const waited = (...parts: [number, number][]) => { const r = play(...parts, [-50, 3000]); assert.equal(r.h, 'done'); return r.ms - parts.reduce((n, [, ms]) => n + ms, 0); };

test('a whole sentence ends 700 ms after its last word', () => {
  const ms = waited([-50, 600], [-18, 1600]);
  assert.ok(ms >= 700 && ms <= 860, `${ms}`);
});

test('two clauses with half a second between them are one turn', () => {
  assert.equal(play([-50, 400], [-20, 1600], [-50, 560], [-20, 1200]).h, 'more');
  assert.equal(play([-50, 400], [-20, 1600], [-50, 400], [-20, 1200], [-50, 560], [-20, 900]).h, 'more');
});

test('it waits longer after a word or two, and for somebody who pauses a lot', () => {
  const few = waited([-50, 400], [-20, 700]);
  assert.ok(few >= 1300 && few <= 1460, `${few}`);
  const slow = waited([-50, 400], [-20, 900], [-50, 800], [-20, 900]);
  assert.ok(slow >= 1200 && slow <= 1500, `${slow}`);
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
