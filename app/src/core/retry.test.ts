import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retryChunk } from './retry.ts';

test('retryChunk succeeds when a chunk appears on a later try', async () => {
  let n = 0;
  const got = await retryChunk(async () => {
    if (++n < 3) throw new Error('404');
    return 'ok';
  }, 4, 1);
  assert.equal(got, 'ok');
  assert.equal(n, 3);
});

test('retryChunk throws the last error after all tries fail', async () => {
  let n = 0;
  await assert.rejects(() => retryChunk(async () => { throw new Error(`fail-${++n}`); }, 3, 1), /fail-3/);
  assert.equal(n, 3);
});
