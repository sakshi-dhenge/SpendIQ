import assert from 'node:assert/strict';
import { test } from 'node:test';
import { canPause, runs, type Moment } from './clock.ts';

const going: Moment = { open: true, paused: false, held: false, talking: false, waits: false, last: false, calm: false };

test('time passes only while nothing asks for the page to stay', () => {
  assert.equal(runs(going), true);
  assert.equal(runs({ ...going, open: false }), false);
  for (const why of ['paused', 'held', 'talking', 'waits', 'last', 'calm'] as const) assert.equal(runs({ ...going, [why]: true }), false, why);
});

test('Pause is there only when there is something to stop', () => {
  assert.deepEqual([canPause(going), canPause({ last: true, calm: false }), canPause({ last: false, calm: true })], [true, false, false]);
});
