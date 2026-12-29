import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore, now } = await import('./store.ts');
const { useAbout } = await import('./about.ts');
const { useRecapLooks } = await import('./recap.ts');
const { answerWorth, takeWorthBack } = await import('./worth.ts');
const { world } = await import('./did.ts');
const { answerTo, recapOf } = await import('../brain/recap/index.ts');
const { drawable } = await import('../features/recap/look.ts');
while (![useStore, useAbout, useRecapLooks].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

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

const kurta = () => {
  const page = recapOf({ ...world(), verdicts: useAbout.getState().verdicts }, now(), 0)?.pages.find((p) => p.is === 'worth');
  assert.ok(page?.is === 'worth');
  return page;
};
const answer = () => answerTo(kurta(), useAbout.getState().verdicts);

test('an answer to "worth it?" is kept, can be changed, and can be taken back', () => {
  const page = kurta();
  const before = useAbout.getState();
  assert.equal(answer(), undefined);
  answerWorth(page, true);
  assert.equal(answer(), true);
  answerWorth(page, false);
  assert.equal(answer(), false);
  assert.equal(useAbout.getState().verdicts.length, before.verdicts.length + 1);
  takeWorthBack(page);
  assert.deepEqual([useAbout.getState().verdicts, useAbout.getState().book], [before.verdicts, before.book]);
});

test('taking an answer back leaves the earlier ones, and what was learned from them', () => {
  const page = kurta();
  const old = ['2026-10-24', '2026-11-09', '2026-11-10'].map((d) => ({ subject: 'kurta', worth: true, at: `${d}T10:00:00` }));
  useAbout.setState((s) => ({ verdicts: [...old, ...s.verdicts] }));
  answerWorth(page, true);
  const learned = () => useAbout.getState().book.facts.find((f) => f.key === 'worth' && f.subject === 'kurta');
  assert.equal(learned()?.events, 4, 'it goes under the name it already has');
  takeWorthBack(page);
  assert.equal(learned()?.events, 3);
});
