import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import { setImmediate } from 'node:timers/promises';
import type { GuardConfig } from '../guard/types.ts';

const mocks: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: (_, fn) => globalThis.resume = fn };',
  '@react-native-async-storage/async-storage': 'export default { getItem: async () => null, setItem: async () => {} };',
  './index': "export const guard = { platform: 'android', configure: async config => globalThis.pills.push(config), permissions: async () => { globalThis.checks++; return {}; } };",
};
registerHooks({ resolve: (name, ctx, next) => mocks[name] ? { url: 'data:text/javascript,' + encodeURIComponent(mocks[name]), shortCircuit: true } : next(name, ctx) });
const { useStore } = await import('../state/store.ts');
const { startGuardSync } = await import('../guard/sync.ts');

test('resuming checks permission without rebuilding, and buying updates the pill', async () => {
  const phone = Object.assign(globalThis, { pills: [] as GuardConfig[], checks: 0, resume: (_state: string) => {} });
  useStore.getState().finishSetup(true);
  startGuardSync();
  await setImmediate();
  phone.resume('active');
  await setImmediate();
  assert.equal(phone.checks, 2);
  assert.equal(phone.pills.length, 1);
  assert.ok(phone.pills[0].days.length > 31, 'the sample month still has an amount after midnight');
  assert.deepEqual(phone.pills[0].days.at(-1), phone.pills[0].days[0]);
  useStore.getState().buy({ categoryId: 'food', item: 'Tea', amount: 10, heard: '' });
  await setImmediate();
  assert.equal(phone.pills.length, 2);
  assert.notEqual(phone.pills[0].days[0].food.text, phone.pills[1].days[0].food.text);
  useStore.getState().setDemoClock('2026-12-27T10:00:00');
  await setImmediate();
  assert.equal(phone.pills.length, 3);
});
