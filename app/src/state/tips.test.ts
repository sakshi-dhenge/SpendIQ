import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Answer, Sheet } from '../brain/forAI.ts';

// The stores are the real ones. Only the phone under them and the server are replaced.
const server = { sent: [] as Sheet[], answer: async (): Promise<Answer> => ({ ways: [] }) };
Object.assign(globalThis, { server });
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '../services/coach.ts': 'export const coach = { advise: (sheet) => { globalThis.server.sent.push(sheet); return globalThis.server.answer(); } };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('./store.ts');
const { useAI } = await import('./ai.ts');
const { useTipStore } = await import('./tips.ts');
while (![useStore, useAI, useTipStore].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const tips = () => useTipStore.getState();
const note = (spent: Sheet['month']['spent'] = 75): Sheet => ({ v: 1, lang: 'en-IN', month: { part: 'late', spent, saving_for_a_goal: true }, budgets: [], places: [], habits: [], ways: [{ tag: 'way_1', kind: 'cabs' }] });
const real: Answer = { ways: [{ way: 'way_1', say: 'Take the metro.' }] };

beforeEach(() => {
  s().leaveDemo();
  s().finishSetup(false);
  useAI.getState().notNow();
  server.sent = [];
  server.answer = async () => real;
});

test('nothing is sent until they turn it on, and the same note is sent once', async () => {
  await tips().ask(note());
  assert.equal(server.sent.length, 0);
  useAI.getState().turnOn();
  await Promise.all([tips().ask(note()), tips().ask(note())]);
  await tips().ask(note());
  assert.equal(server.sent.length, 1);
  assert.equal(tips().last?.note, JSON.stringify(note()));
  await tips().ask(note(100));
  assert.equal(server.sent.length, 2);
});

test('turning it off forgets the note, also one that is on its way', async () => {
  useAI.getState().turnOn();
  const going = tips().ask(note());
  useAI.getState().notNow();
  await going;
  assert.deepEqual([useAI.getState().on, tips().last], [false, undefined]);
});

test('samples never show in their own month, and a yes in the sample month isn’t one here', async () => {
  useAI.getState().turnOn();
  server.answer = async () => ({ ...real, sample: true });
  await tips().ask(note());
  assert.equal(tips().last, undefined);

  s().resetDemo();
  useAI.getState().turnOn();
  await tips().ask(note());
  assert.equal(tips().last?.answer.sample, true);
  s().leaveDemo();
  assert.deepEqual([useAI.getState().on, tips().last], [false, undefined]);
});

test('a failed call leaves the page as it is, and the next visit tries again', async () => {
  useAI.getState().turnOn();
  server.answer = async () => { throw new Error('offline'); };
  await tips().ask(note());
  assert.equal(tips().last, undefined);
  server.answer = async () => real;
  await tips().ask(note());
  assert.deepEqual(tips().last?.answer, real);
});
