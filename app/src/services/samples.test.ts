import assert from 'node:assert/strict';
import { test } from 'node:test';
import { askOnce, onlyTheirs } from './samples.ts';
import type { Coach } from './types.ts';

const file = { uri: 'x', name: 'x', mime: 'image/png' };
const CALLS = ['hear', 'readDocument', 'understand', 'converse', 'closer', 'answer', 'places', 'advise', 'shop'] as const;
function server() {
  const calls: string[] = [];
  const spoken: boolean[] = [];
  const made = Object.fromEntries(CALLS.map((name) => [name, async () => { calls.push(name); return 'read'; }]));
  return { calls, spoken, coach: { mode: 'live', hush() {}, ...made, speak: async (_: string, __: string, here?: boolean) => void spoken.push(!!here) } as unknown as Coach };
}
const run = (c: Coach, name: (typeof CALLS)[number]) => (c[name] as (...a: unknown[]) => Promise<unknown>)(file, 'en-IN', []);

test('a server that has only samples never puts one in a real month', async () => {
  let asked = 0;
  const mode = (m: string) => askOnce(async () => { asked++; return { mode: m }; });
  const real = onlyTheirs(server().coach, () => false, mode('mock'));
  await assert.rejects(run(real, 'hear'));
  await assert.rejects(run(real, 'readDocument'));
  assert.equal(await run(real, 'understand'), 'read');
  assert.equal(asked, 1);
  assert.equal(await run(onlyTheirs(server().coach, () => true, mode('mock')), 'hear'), 'read');
  assert.equal(await run(onlyTheirs(server().coach, () => false, mode('live')), 'hear'), 'read');
});

test('a stand-in for Sarvam gets the sample month and nothing real', async () => {
  const mode = askOnce(async () => ({ mode: 'stand-in' }));
  const mine = server();
  const real = onlyTheirs(mine.coach, () => false, mode);
  for (const name of CALLS) await assert.rejects(run(real, name), name);
  await real.speak('Hello', 'en-IN');
  assert.deepEqual([mine.calls, mine.spoken, real.standIn?.()], [[], [true], true]);
  const sample = server();
  const demo = onlyTheirs(sample.coach, () => true, mode);
  for (const name of CALLS) assert.equal(await run(demo, name), 'read');
  await demo.speak('Hello', 'en-IN');
  assert.deepEqual([sample.calls, sample.spoken], [[...CALLS], [false]]);
});

test('when nobody knows what the server is, nothing real is sent', async () => {
  const mine = server();
  const real = onlyTheirs(mine.coach, () => false, askOnce(async () => { throw new Error('offline'); }));
  for (const name of CALLS) await assert.rejects(run(real, name), name);
  await real.speak('Hello', 'en-IN');
  assert.deepEqual([mine.calls, mine.spoken], [[], [true]]);
});
