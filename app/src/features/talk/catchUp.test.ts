import assert from 'node:assert/strict';
import { test } from 'node:test';
import { caughtUp, NEXT_MS } from './catchUp.ts';

test('words come out one at a time, and a long burst is out in under a second', () => {
  assert.deepEqual([caughtUp(0, 3), caughtUp(1, 3), caughtUp(2, 3), caughtUp(3, 3)], [1, 2, 3, 3]);
  let out = 0, steps = 0;
  while (out < 60) { out = caughtUp(out, 60); steps++; }
  assert.ok(steps * NEXT_MS < 1000, `${steps * NEXT_MS} ms`);
});
