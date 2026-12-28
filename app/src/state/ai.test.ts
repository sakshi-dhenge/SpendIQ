import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const saved = new Map<string, string>();
Object.assign(globalThis, { saved });
const STUB: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = globalThis.saved; export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (STUB[name] ? { url: `data:text/javascript,${encodeURIComponent(STUB[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('./store.ts');
const { useAI } = await import('./ai.ts');
while (![useStore, useAI].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));
const is = () => { const { on, asked } = useAI.getState(); return [on, asked]; };

test('it starts off and unasked, and their own answer is kept', async () => {
  assert.deepEqual(is(), [false, false]);
  useAI.getState().notNow();
  await useAI.persist.rehydrate();
  assert.deepEqual(is(), [false, true]);
  useAI.setState({ on: false, asked: false });
});

test('a yes in the sample month isn’t one for their own, and a visit there doesn’t lose theirs', () => {
  const s = () => useStore.getState();
  s().finishSetup(false);
  assert.deepEqual(is(), [false, false]);
  useAI.getState().turnOn();
  s().resetDemo();
  assert.deepEqual(is(), [false, false]);
  useAI.getState().notNow();
  s().finishSetup(false);
  assert.deepEqual(is(), [true, true]);
});
