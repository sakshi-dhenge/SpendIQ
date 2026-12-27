import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
  '../services/coach.ts': 'export const coach = { places: async () => [] };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { default: phone } = await import('@react-native-async-storage/async-storage');
const { useStore } = await import('../../state/store.ts');
const { useAbout } = await import('../../state/about.ts');
const { useJobs } = await import('../../state/jobs.ts');
const { usePlaces } = await import('../../state/places.ts');
const { comeBack, visitSample } = await import('./visit.ts');
while (![useStore, useAbout, useJobs, usePlaces].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
// Read the way a restart would read it, so a key that is saved as nothing compares as nothing.
const mine = () => JSON.parse(JSON.stringify({ profile: s().profile, goal: s().goal, spends: s().spends, skips: s().skips, categories: s().categories, facts: useAbout.getState().book.facts, watches: useJobs.getState().watches, learned: usePlaces.getState().learned }));

test('a person can look at the sample month and find their own month exactly as they left it', async () => {
  s().finishSetup(false);
  s().setProfile({ monthlyPay: 55_000 });
  s().setGoal({ name: 'Scooter', target: 60_000, planDays: 180 });
  s().importSpends([{ id: 'own-1', at: new Date().toISOString(), merchant: 'Chai stall', amount: 40, categoryId: 'food', source: 'manual' }]);
  s().skip({ item: 'Sweets', amount: 200, categoryId: 'food', heard: '' });
  s().importSpends([{ id: 'own-2', at: new Date().toISOString(), merchant: 'Swiggy', amount: 420, categoryId: 'food', source: 'sms' }]);
  usePlaces.getState().teach('Swiggy', { categoryId: 'groceries' });
  const before = mine();
  assert.ok(before.facts.some((f: { key: string }) => f.key === 'goal'), 'the goal is something they told us');

  await visitSample();
  assert.equal(s().demo, true);
  assert.notEqual(s().goal.name, 'Scooter', 'the sample person has their own goal');
  assert.ok(!s().spends.some((x) => x.id === 'own-1'), 'their payments are not shown as the sample person’s');
  // Whatever they try in the sample must stay there.
  s().skip({ item: 'Biryani', amount: 500, categoryId: 'food', heard: '' });
  s().setProfile({ monthlyPay: 1 });
  usePlaces.getState().teach('Swiggy', { categoryId: 'shopping' });
  // Asking twice must not copy the sample over what is waiting.
  await visitSample();

  assert.equal(await comeBack(), true);
  assert.deepEqual(mine(), before);
  assert.equal(s().demo, false);
  assert.equal(s().ready, true);
  assert.equal(await phone.getItem('spendiq-mine'), null, 'the copy is let go only after it is back');
  assert.equal(await comeBack(), false, 'with nothing put aside there is nothing to change');
  assert.deepEqual(mine(), before);
});
