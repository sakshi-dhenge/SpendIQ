import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';

const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('./store.ts');
const { useAbout } = await import('./about.ts');
const { useDid, world } = await import('./did.ts');
const { moneyNow, partsOf } = await import('../core/moneyNow.ts');
const { byGoal, goalId, goalsOfSkip, roomForGoal } = await import('../core/money.ts');
const { widgetOn } = await import('../guard/widget.ts');
while (![useStore, useAbout, useDid].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const at = () => new Date(s().demoClock);
const now = () => moneyNow({ ...world(), told: s().told }, at());
/** What the Goals page draws, and the one rule of it: the three are the bank, to the rupee. */
const parts = () => {
  const p = partsOf(now().free!);
  assert.equal(p.free + p.wallet + p.rest, p.bank);
  assert.ok([p.free, p.wallet, p.rest].every((n) => Number.isInteger(n) && n >= 0), JSON.stringify(p));
  return p;
};
beforeEach(() => { s().leaveDemo(); s().finishSetup(true); });

test('free, the wallet, and bills and budgets are the bank', () => {
  assert.deepEqual(parts(), { bank: 32_730, free: 13_731, wallet: 6050, rest: 12_949, short: 0 });
  assert.equal(parts().free, now().free!.free, 'the same as Free to save on Home');
});

test('they still are with a cushion, a wallet that is short, and nothing in it', () => {
  const profile = s().profile;
  for (const cushion of [1000, 13_731, 15_000, 32_730, 90_000]) { useStore.setState({ profile: { ...profile, cushion } }); parts(); }
  assert.deepEqual([parts().free, parts().wallet], [0, 0]);
  useStore.setState({ profile, goal: { ...s().goal, wallet: [] } });
  assert.deepEqual([parts().wallet, parts().free], [0, 13_731 + 6050]);
});

test('putting money aside moves it from free to the wallet, and Undo moves it back', () => {
  const was = parts();
  const did = useDid.getState().doIt('goal', [{ do: 'add', id: 'free-1', by: 'free', amount: 5000, goal: 'Goa trip' }]);
  assert.deepEqual(parts(), { ...was, free: was.free - 5000, wallet: was.wallet + 5000 });
  useDid.getState().undo(did);
  assert.deepEqual(parts(), was);
});

test('a skip names the goal that got it, whichever is picked', () => {
  const id = s().skipShop({ item: 'Pizza', categoryId: 'food', shop: 'Swiggy', amount: 400 });
  useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'food', amount: 400, goal: 'Goa trip' }]);
  const names = () => goalsOfSkip(s(), id).map((g) => g.name);
  const steps = () => useDid.getState().log.flatMap((d) => d.steps).flatMap((x) => (x.do === 'save' ? [x] : []));
  const widget = () => widgetOn({ ...world(), profile: s().profile }, at()).detail;
  const said = widget();
  assert.match(said, /Goa trip/);
  s().pickGoal('safety');
  assert.deepEqual([names(), byGoal(s(), steps()), widget()], [['Goa trip'], [{ name: 'Goa trip', amount: 400 }], said]);
  // The next one goes to the goal that is picked now, and the page tells them apart.
  const next = s().skipShop({ item: 'Rolls', categoryId: 'food', shop: 'Zomato', amount: 200 });
  useDid.getState().doIt('goal', [{ do: 'save', skipId: next, from: 'food', amount: 200, goal: 'Emergency money' }]);
  assert.deepEqual(byGoal(s(), steps()), [{ name: 'Goa trip', amount: 400 }, { name: 'Emergency money', amount: 200 }]);
  s().pickGoal('goa');
  s().finishGoal();
  assert.deepEqual(names(), ['Goa trip'], 'finished, and it still got it');
});

test('there is room for four goals', () => {
  for (const name of ['Bike', 'Phone']) { assert.ok(roomForGoal(s())); useAbout.getState().tell([{ key: 'goal', value: { name, amount: 9000, by: '2027-12-30' } }], 'said'); }
  assert.equal(new Set([s().goal, ...s().otherGoals].map(goalId)).size, 4);
  assert.equal(roomForGoal(s()), false);
});
