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
const { removeSkip } = await import('./skips.ts');
const { daysTo, goalsNow, goalState, monthLeaves } = await import('../core/goal.ts');
const { moneyNow, placesOf } = await import('../core/moneyNow.ts');
const { goalId, walletOf } = await import('../core/money.ts');
const { tipsFor, allTips } = await import('../brain/tips.ts');
const { default: storage } = await import('@react-native-async-storage/async-storage');
while (![useStore, useAbout, useDid].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const at = () => new Date(s().demoClock);
const money = () => moneyNow({ ...world(), told: s().told }, at());
const names = () => [s().goal.name, ...s().otherGoals.map((g) => g.name)];
const put = (amount: number, id = `free-${amount}`) => useDid.getState().doIt('goal', [{ do: 'add', id, by: 'free', amount, goal: s().goal.name }]);
beforeEach(() => { s().leaveDemo(); s().finishSetup(true); });

test('the sample has two goals, and none of its amounts moved', () => {
  assert.deepEqual(names(), ['Goa trip', 'Emergency money']);
  assert.deepEqual([money().free!.bank, money().free!.free], [32_730, 13_731]);
  assert.deepEqual(goalsNow(world(), at()).map((x) => [x.id, x.g.saved, x.g.left, x.g.fed]), [['goa', 9250, 13_250, undefined], ['safety', 9000, 41_000, 3000]]);
});

test('money in two wallets is counted once, whichever goal is picked, and the sooner one has it first', () => {
  const was = money().free!.free;
  s().pickGoal('safety');
  put(2000);
  for (const id of ['goa', 'safety']) {
    s().pickGoal(id);
    const m = money();
    assert.deepEqual([m.promised, m.free!.goal, m.free!.free], [8050, 8050, was - 2000]);
    const p = placesOf(m.free!);
    assert.equal(p.card + p.coming + p.budgets + p.cushion + m.wallets.reduce((n, w) => n + w.has, 0) + p.free, p.bank);
  }
  // Room for 7,000 of the 8,050: the trip in February keeps all of its own.
  useStore.setState((x) => ({ profile: { ...x.profile, cushion: money().free!.free + 1050 } }));
  assert.deepEqual(money().wallets.map((w) => [w.id, w.has]), [['goa', 6050], ['safety', 950]]);
  assert.equal(goalsNow(world(), at())[1].g.short, 1050);
});

test('together they never ask more than a usual month leaves', () => {
  useAbout.getState().tell([{ key: 'goal', value: { name: 'Bike', amount: 90_000, by: '2027-06-30' } }], 'said');
  const all = goalsNow(world(), at());
  assert.equal(all.length, 3);
  assert.ok(all.reduce((n, x) => n + x.g.each, 0) <= monthLeaves(world(), at())!);
  assert.ok(all.some((x) => !x.g.fits && +x.g.arrivesOn! > +x.g.by), 'the one that no longer fits gets a later day');
});

test('picking and adding lose nothing, and the same name is the same goal', () => {
  const [goa, safety] = [s().goal, s().otherGoals[0]];
  s().pickGoal('safety');
  assert.deepEqual([s().goal, s().otherGoals], [safety, [goa]]);
  s().pickGoal('nobody');
  assert.equal(s().goal, safety);
  useAbout.getState().tell([{ key: 'goal', value: { name: 'Bike', amount: 90_000, by: '2027-12-30' } }], 'said');
  assert.deepEqual([s().goal.name, s().goal.wallet, names().sort()], ['Bike', [], ['Bike', 'Emergency money', 'Goa trip']]);
  useAbout.getState().tell([{ key: 'goal', value: { name: 'goa trip', amount: 25_000 } }], 'said');
  assert.deepEqual([goalId(s().goal), s().goal.target, s().otherGoals.length, goalState(world(), at()).saved], ['goa', 25_000, 2, 9250]);
});

test('finishing picks the next one, and undo brings it back whatever is picked by then', () => {
  const back = s().finishGoal();
  assert.deepEqual([names(), s().pastGoals.length, money().promised], [['Emergency money'], 1, 0]);
  put(500);
  back();
  assert.deepEqual([names(), s().pastGoals.length, money().promised], [['Goa trip', 'Emergency money'], 0, 6550]);
});

test('a skip taken back leaves the goal it went to, picked or not, and comes back to the same one', () => {
  const id = s().skipShop({ item: 'Pizza', categoryId: 'food', shop: 'Swiggy', amount: 300 });
  const did = useDid.getState().doIt('food', [{ do: 'save', skipId: id, from: 'food', amount: 300, goal: 'Goa trip' }]);
  const of = (which: string) => { const g = [s().goal, ...s().otherGoals].find((x) => goalId(x) === which)!; return walletOf(g, s().spends, at()).promised; };
  assert.equal(of('goa'), 6350);
  s().pickGoal('safety');
  const again = removeSkip(id);
  assert.deepEqual([of('goa'), of('safety')], [6050, 0]);
  again();
  assert.deepEqual([of('goa'), of('safety')], [6350, 0]);
  const redo = useDid.getState().undo(did);
  assert.equal(of('goa'), 6050);
  redo();
  assert.deepEqual([of('goa'), of('safety')], [6350, 0]);
});

test('the next SIP goes where the last one went', () => {
  const sip = s().spends.findLast((x) => x.item === 'SIP')!;
  const { goal: _, ...next } = { ...sip, id: 'jan-sip', at: '2027-01-05T08:00:00' };
  s().importSpends([next, { ...next, id: 'other', merchant: 'Bajaj Finance', at: '2027-01-07T08:00:00' }]);
  assert.deepEqual(['jan-sip', 'other'].map((id) => s().spends.find((x) => x.id === id)?.goal), ['safety', undefined]);
});

test('a month saved before there could be two opens as it was', async () => {
  const saved = JSON.parse((await storage.getItem('spendiq'))!);
  delete saved.state.otherGoals;
  await storage.setItem('spendiq', JSON.stringify(saved));
  await useStore.persist.rehydrate();
  assert.deepEqual([s().goal.name, s().goal.wallet!.length, s().otherGoals], ['Goa trip', 8, []]);
});

test('what a tip showed is the day they get, and it isn’t asked for twice', () => {
  const [tip] = allTips(world(), at());
  assert.deepEqual([tip.put, tip.days], [5000, 23]);
  put(5000);
  s().setGoal({ planDays: daysTo(s().goal, tip.on) });
  const g = goalState(world(), at());
  assert.deepEqual([+g.arrivesOn!, g.fits], [+tip.on, true]);
  assert.ok(!allTips(world(), at()).some((x) => x.put));
  // A change that keeps money every month pays for the sooner day it brings.
  s().pickGoal('safety');
  const was = goalState(world(), at()).each;
  const way = allTips(world(), at()).find((x) => x.way)!;
  s().setGoal({ planDays: daysTo(s().goal, way.on) });
  const then = goalState(world(), at());
  assert.ok(then.fits && then.each - was <= way.way!.saves, `${then.each} after ${was}, and ${way.way!.saves} kept`);
});

test('a tip wins a day or more, and Chanakya’s order stands only for today, this goal and what is still true', () => {
  const l = world();
  const all = allTips(l, at());
  assert.ok(all.length > 1 && all.every((x) => x.days >= 1));
  const [a, b] = all.map((x) => x.id);
  const his = (goal: { of: string; tips: string[] }, day = '2026-12-26') => { const r = tipsFor({ ...l, found: { day, id: '', goal } }, at()); return [r.his, r.tips.map((x) => x.id)]; };
  const own = [false, all.slice(0, 3).map((x) => x.id)];
  assert.deepEqual(his({ of: 'goa', tips: [b, 'gone', a] }), [true, [b, a]]);
  assert.deepEqual(his({ of: 'goa', tips: ['gone'] }), own);
  assert.deepEqual(his({ of: 'safety', tips: [b] }), own);
  assert.deepEqual(his({ of: 'goa', tips: [b] }, '2026-12-25'), own);
});
