import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { now, useStore } = await import('./store.ts');
const { useRecapLooks } = await import('./recap.ts');
const { drawable, toldBy } = await import('../features/recap/look.ts');
const { recapOf } = await import('../brain/recap/index.ts');
const { world } = await import('./did.ts');
while (![useStore, useRecapLooks].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const looks = () => useRecapLooks.getState();
beforeEach(() => {
  useStore.getState().leaveDemo();
  useStore.getState().finishSetup(true);
  useRecapLooks.setState({ looks: {} });
});

test('a look is drawn once for each month or week, and stays', () => {
  const among = ['a', 'b', 'c'];
  const first = looks().draw('month:2026-12', among);
  for (let n = 0; n < 40; n++) assert.equal(looks().draw('month:2026-12', among), first);
  const seen = new Set(Array.from({ length: 200 }, (_, n) => looks().draw(`week:${n}`, among)));
  assert.deepEqual([...seen].sort(), among);
});

test('a look that is gone after an update is drawn again', () => {
  useRecapLooks.setState({ looks: { 'month:2026-12': 'old' } });
  assert.equal(looks().draw('month:2026-12', ['new']), 'new');
  assert.equal(looks().looks['month:2026-12'], 'new');
});

test('starting the sample month again forgets its looks', () => {
  looks().draw('month:2026-12', ['a']);
  useStore.getState().resetDemo();
  assert.deepEqual(looks().looks, {});
});

test('chance never picks the plain look once there is another', () => {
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
