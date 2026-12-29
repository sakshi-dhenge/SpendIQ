import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { now, useStore } = await import('../../state/store.ts');
const { drawable, lookOf, toldBy } = await import('./look.ts');
const { recapOf } = await import('../../brain/recap/index.ts');
const { world } = await import('../../state/did.ts');
while (!useStore.persist.hasHydrated()) await new Promise((r) => setTimeout(r, 1));

beforeEach(() => {
  useStore.getState().leaveDemo();
  useStore.getState().finishSetup(true);
});

test('the look of a month comes from the person and the month alone', () => {
  const among = ['paper', 'story', 'magazine'];
  const autumn = (who: string) => [9, 10, 11].map((m) => lookOf(who, new Date(2026, m, 28), among));
  // Written down, because every other browser has to arrive at the same ones.
  assert.deepEqual(['sample', 'student', 'emis', 'family'].map((who) => autumn(who)[2]), ['story', 'magazine', 'paper', 'paper']);
  assert.equal(lookOf('sample', new Date(2026, 11, 1), among), lookOf('sample', new Date(2026, 11, 26, 23), among));
  for (const who of ['sample', 'mine']) assert.deepEqual(autumn(who).sort(), [...among].sort(), who);
});

test('no month gets the plain look once there is another', () => {
  assert.deepEqual(drawable([{ id: 'plain', drawn: false }]), ['plain']);
  assert.deepEqual(drawable([{ id: 'plain', drawn: false }, { id: 'paper', drawn: true }, { id: 'poster', drawn: true }]), ['paper', 'poster']);
});

test('a look can leave pages out, but never the first or the last', () => {
  const recap = recapOf(world(), now(), 0)!;
  const kinds = (tells?: (p: { is: string }) => boolean) => toldBy({ tells }, recap).pages.map((p) => p.is);
  assert.deepEqual(kinds(), recap.pages.map((p) => p.is));
  assert.deepEqual(kinds((p) => p.is !== 'loyal'), ['headline', 'danger', 'leak', 'veto', 'goal', 'badge']);
  assert.deepEqual(kinds(() => false), ['headline', 'badge']);
});
