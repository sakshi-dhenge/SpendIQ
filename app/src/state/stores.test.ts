import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Intent } from '../core/types.ts';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: (_, fn) => { (globalThis.woken ??= []).push(fn); return { remove() {} }; } };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); globalThis.writes = Object.create(null); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => { globalThis.writes[k] = (globalThis.writes[k] ?? 0) + 1; m.set(k, v); }, removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { undoable, useStore } = await import('./store.ts');
const { useAbout } = await import('./about.ts');
const { useQuestion } = await import('./question.ts');
const { useJobs } = await import('./jobs.ts');
const { useDid, world } = await import('./did.ts');
const { removeSkip } = await import('./skips.ts');
const { skippedAnswer } = await import('../ai/agent/plainFacts.ts');
const { importMessages } = await import('../core/messageImport.ts');
const { makeRoom } = await import('../core/plan.ts');
const { NO_GOAL, dayKey, categoryState, countable, cumulative, todayState } = await import('../core/money.ts');
const { goalState } = await import('../core/goal.ts');
const { accountsNow } = await import('../core/accounts.ts');
const { moneyNow } = await import('../core/moneyNow.ts');
const { nowCards } = await import('../brain/now.ts');
const { insightsOf } = await import('../brain/insights/index.ts');
const stores = [useStore, useAbout, useQuestion, useJobs, useDid];
while (!stores.every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const about = () => useAbout.getState();
const has = (key: string) => about().book.facts.some((f) => f.key === key);
const intent = (item: string, amount: number): Intent => ({ item, amount, categoryId: 'groceries', heard: '' });

beforeEach(() => {
  s().leaveDemo();
  s().finishSetup(true);
});
const realPerson = () => {
  s().leaveDemo();
  // As the end of the first run does it, so that the sample's goal is never theirs.
  s().setGoal(NO_GOAL);
  s().finishSetup(false);
  about().tell([{ key: 'goal', value: { name: 'Phone', amount: 20000, by: '2027-06-30' } }, { key: 'goalWhy', value: 'for college' }, { key: 'pay', value: 55000 }, { key: 'payday', value: 5 }, { key: 'bill', subject: 'rent', value: { amount: 12000 } }], 'said');
};

test('undo takes back the choice it belongs to, not the newest one', () => {
  for (const [how, list] of [['buy', 'spends'], ['skip', 'skips'], ['wait', 'wishes']] as const) {
    const before = s()[list].length;
    const first = s()[how](intent('Milk', 60));
    const second = s()[how](intent('Rice', 900));
    s().takeBack(how, first);
    assert.deepEqual([s()[list].length, s()[list].at(-1)?.id], [before + 1, second], how);
  }
});

test('everything told, judged and asked in the sample month ends with it, by either way out', () => {
  for (const back of [true, false]) {
    s().resetDemo();
    about().tell([{ key: 'shoeSize', value: '9' }], 'said');
    about().judge('Dosa', true);
    useQuestion.getState().show({ kind: 'worth', id: 'worth:dosa', spendId: 'x', subject: 'Dosa' });
    useJobs.getState().watch({ item: { query: 'backpack' } });
    if (back) {
      s().leaveDemo();
      assert.deepEqual(about().book, { facts: [], removed: [], asked: [] });
    }
    s().finishSetup(false);
    about().tell([{ key: 'payday', value: 5 }], 'said');
    assert.deepEqual([about().book.facts.map((f) => f.key), about().book.asked, about().verdicts], [['payday'], [], []]);
    assert.equal(useQuestion.getState().shown, undefined);
    assert.deepEqual([useJobs.getState().watches, useJobs.getState().sample], [[], false]);
    s().finishSetup(true);
  }
});

test('no goal is still no goal after the app is opened again', async () => {
  realPerson();
  about().remove('goal');
  await useStore.persist.rehydrate();
  assert.deepEqual([s().goal.name, s().goal.target, has('goal')], ['', 0, false]);
});

test('a removed goal, salary, rent or payday is used nowhere, and undo puts back every copy', () => {
  realPerson();
  const [book, profile, goal] = [about().book, s().profile, s().goal];
  for (const [id, key, copy] of [['goal', 'goal', () => s().goal.target], ['pay', 'pay', () => s().profile.monthlyPay], ['bill:rent', 'bill', () => s().profile.rent], ['payday', 'payday', () => undefined]] as const) {
    const undo = about().remove(id);
    assert.deepEqual([has(key), !!copy()], [false, false], id);
    if (id === 'goal') assert.equal(has('goalWhy'), false);
    // Editing something else must not bring it back.
    s().setProfile({ lang: 'hi-IN' });
    assert.equal(has(key), false, id);
    s().setProfile({ lang: profile.lang });
    undo();
    assert.deepEqual([about().book, s().profile, s().goal], [book, profile, goal], id);
  }
});

test('one question survives a reload, and either answer survives another import', async () => {
  const { samePayment } = await import('./store.ts');
  for (const same of [false, true]) {
    realPerson();
    const first = s().buy(intent('Dinner', 500));
    const bank = { id: 'bank', source: 'sms' as const, at: s().spends[0].at, amount: 500, merchant: 'Pharmacy', categoryId: 'other', ref: '123456789012' };
    s().importSpends([bank]);
    await useStore.persist.rehydrate();
    assert.deepEqual(samePayment(s())?.map((p) => p.id), [first, 'bank']);
    s().resolvePayment(first, 'bank', same);
    s().importSpends([bank]);
    assert.equal(s().spends.length, same ? 1 : 2);
    assert.equal(samePayment(s()), undefined);
  }
});

test('skipping a demo cart keeps the exact total until one payment reaches Food, even if read twice', async () => {
  const { billFor, starter, orderPayment } = await import('../core/order.ts');
  const { paidNudge } = await import('../moment/nudge.ts');
  const { now } = await import('./store.ts');
  const total = billFor(starter).total;
  const left = () => s().categories.map((c) => categoryState(c, s().spends, now()).left);
  const [food, ...others] = left();
  assert.equal(food, 840);
  const skip = () => s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy', amount: total });
  const id = skip();
  assert.equal(skip(), id);
  assert.equal(s().skips.find((x) => x.id === id)?.amount, 500);
  assert.deepEqual(left(), [840, ...others]);
  const row = orderPayment(total, now());
  s().importSpends([row]);
  s().importSpends([row]);
  assert.equal(s().skips.some((x) => x.id === id), false);
  assert.deepEqual(left(), [340, ...others]);
  const after = paidNudge(world(), [row], now());
  assert.equal(after?.title, '₹340 left for food');
  assert.match(after!.detail, /^After ₹500 to Swiggy/);
});

test('a purchase told and then paid for is counted once, and a second order of the same price is counted too', async () => {
  const { samePayment } = await import('./store.ts');
  const { toldFor } = await import('../core/money.ts');
  const food = { ...intent('Chicken biryani', 500), categoryId: 'food' };
  const before = s().spends.length;
  const told = s().buy(food);
  const pay = (id: string) => {
    const row = { id, at: s().demoClock, merchant: 'Swiggy', amount: 500, categoryId: 'food', source: 'sms' as const };
    const match = toldFor(row, s().spends.slice(before));
    s().importSpends([row]);
    if (match) s().resolvePayment(match.id, id, true);
  };
  pay('first');
  assert.deepEqual([s().spends.slice(before).map((x) => x.id), samePayment(s())], [[told], undefined]);
  pay('second');
  assert.deepEqual(s().spends.slice(before).map((x) => x.id), [told, 'second']);
});

test('buy replaces the oldest matching plan and undo restores its place', () => {
  s().setDemoClock('2026-12-31T20:00:00');
  const plan = () => s().plan({ ...intent('Dinner', 1200), on: '2026-12-31' });
  const first = plan(), second = plan();
  assert.equal(new Date(s().spends.find(x => x.id === first)!.at).getHours(), 18);
  for (let i = 0; i < 2; i++) {
    const bought = s().buy(intent('Dinner', 1030));
    assert.equal(s().spends.find(x => x.id === bought)?.planned, true);
    assert.equal(s().spends.some(x => x.id === first), false);
    assert.equal(s().spends.some(x => x.id === second), true);
    s().takeBack('buy', bought);
    assert.ok(s().spends.some(x => x.id === first));
  }
  s().takeBack('buy', first);
  assert.equal(s().spends.some(x => x.id === first), false);
});

test('only a payment before 4 AM can use yesterday’s plan, even across a year boundary', () => {
  for (const hour of ['03', '04']) {
    const plan = s().plan({ ...intent('Dinner', 1200), on: '2026-12-31' });
    const payment = { id: hour, at: '2027-01-01T' + hour + ':59:00', source: 'sms' as const, amount: 1200, merchant: 'Dinner', categoryId: 'groceries' };
    s().importSpends([payment]);
    assert.equal(s().importSpends([payment]).added, 0);
    assert.equal(s().spends.some(x => x.id === plan), hour === '04');
    assert.equal(!!s().spends.find(x => x.id === hour)?.planned, hour === '03');
    s().takeBack('buy', hour);
    assert.ok(s().spends.some(x => x.id === plan));
    s().takeBack('buy', plan);
  }
});

test('unreadable data stays intact across writes and retry, older compatible data opens without samples', async () => {
  const storage = (await import('@react-native-async-storage/async-storage')).default;
  realPerson();
  const id = s().buy(intent('Tea', 40));
  const saved = JSON.parse((await storage.getItem('spendiq'))!);
  for (const bad of ['{', 'null', '{}', JSON.stringify({ ...saved, version: 9 }), JSON.stringify({ ...saved, state: { ...saved.state, spends: [null] } })]) {
    await storage.setItem('spendiq', bad);
    await useStore.persist.rehydrate();
    assert.equal(useStore.persist.hasHydrated(), false, bad.slice(0, 8));
    s().setNudges(false);
    assert.equal(await storage.getItem('spendiq'), bad);
  }
  delete saved.state.skips;
  await storage.setItem('spendiq', JSON.stringify({ state: saved.state, version: 0 }));
  await useStore.persist.rehydrate();
  assert.equal(useStore.persist.hasHydrated(), true);
  assert.deepEqual([s().demo, s().spends.map(x => x.id), s().skips], [false, [id], []]);
});

test('an app list from an older version opens with every shop on and the rides as they were, and so do the people of the demo', async () => {
  const storage = (await import('@react-native-async-storage/async-storage')).default;
  const { readFileSync } = await import('node:fs');
  const { appOn, everyApp } = await import('../core/apps.ts');
  const on = () => everyApp().filter((a) => appOn(s().profile.apps, a));
  const rides = () => on().flatMap((a) => (a.categoryId === 'travel' ? [a.name] : []));
  const shops = everyApp().filter((a) => a.categoryId !== 'travel').length;
  const saved = JSON.parse((await storage.getItem('spendiq'))!);
  const open = async (bytes: string) => { await storage.setItem('spendiq', bytes); await useStore.persist.rehydrate(); assert.ok(useStore.persist.hasHydrated()); };
  const old = (watchedApps: string[]) => JSON.stringify({ ...saved, state: { ...saved.state, profile: { ...saved.state.profile, apps: undefined, watchedApps } } });
  await open(old(['in.swiggy.android', 'com.ubercab']));
  assert.deepEqual([on().length - rides().length, rides()], [shops, ['Uber']]);
  s().setProfile({ apps: { ...s().profile.apps, food: false } });
  await useStore.persist.rehydrate();
  assert.equal(on().some((a) => a.categoryId === 'food'), false, 'a later choice is not moved over again');
  await open(old([]));
  assert.deepEqual([on().length, rides()], [shops, []]);
  for (const id of ['emis', 'family', 'student']) {
    await open(JSON.parse(readFileSync(new URL(`../../public/people/${id}.json`, import.meta.url), 'utf8')).spendiq);
    assert.equal(on().length - rides().length, shops, id);
  }
});

test('the inbox checkpoint changes in the same update as the payment', async () => {
  realPerson();
  s().setReadMessages(true);
  const { importMessages } = await import('../core/messageImport.ts');
  const updates: number[][] = [];
  const off = useStore.subscribe(x => updates.push([x.spends.length, x.messagesReadAt]));
  const at = Date.now();
  await importMessages(s, async () => [{ from: 'VM-TESTBK-S', text: 'Spent Rs.420 On HDFC Bank Card 1234 At SWIGGY', at }], at);
  off();
  assert.deepEqual(updates, [[1, at]]);
});

test('if the message arrived first, undoing the possible match keeps the bank row', async () => {
  const { samePayment } = await import('./store.ts');
  realPerson();
  s().importSpends([{ id: 'bank', at: new Date().toISOString(), source: 'sms', amount: 500, merchant: 'Market', categoryId: 'groceries' }]);
  const bought = s().buy(intent('Fruit', 500));
  assert.deepEqual(samePayment(s())?.map(x => x.id), ['bank', bought]);
  s().takeBack('buy', bought);
  assert.deepEqual(s().spends.map(x => x.id), ['bank']);
  assert.equal(samePayment(s()), undefined);
});

test('a skipped rupee is in one place: its budget, or the goal once they say so', () => {
  const at = () => { const t = new Date(s().demoClock); return { food: categoryState(s().categories.find((c) => c.id === 'food')!, s().spends, t).left, goal: goalState(s(), t).saved }; };
  const start = at();
  const skipId = s().skip({ ...intent('Biryani', 500), categoryId: 'food' });
  assert.deepEqual(at(), start, 'skipping alone moves nothing');
  const save = () => useDid.getState().doIt('goal', [{ do: 'save', skipId, from: 'food', amount: 500, goal: 'Goa trip' }]);
  const first = save();
  assert.deepEqual(at(), { food: start.food - 500, goal: start.goal + 500 });
  useDid.getState().undo(first);
  assert.deepEqual(at(), start);
  const limit = s().categories.find((c) => c.id === 'food')!.limit;
  save();
  s().setDemoClock('2027-01-02T10:00:00');
  assert.equal(s().categories.find((c) => c.id === 'food')!.limit, limit, 'January has its whole budget');
  assert.equal(s().skips.at(-1)!.goal, 500, 'and the goal keeps what it was given');
});

test('money set aside waits for what it was meant for, and comes back when that is skipped', () => {
  s().plan({ item: 'dinner', amount: 1200, categoryId: 'food', on: '2026-12-28' });
  s().setDemoClock('2026-12-28T18:00:00');
  const food = () => s().categories.find((c) => c.id === 'food')!;
  const today = () => todayState(food(), s().spends, new Date(s().demoClock));
  assert.deepEqual([today().left, today().plan?.merchant], [1200, 'dinner']);
  s().buy({ ...intent('Tea', 20), categoryId: 'food' });
  assert.equal(today().plan?.amount, 1200, 'a tea is not the dinner');
  const before = categoryState(food(), s().spends, new Date(s().demoClock)).left;
  const skipped = s().skip({ ...intent('Dinner', 1100), categoryId: 'food' });
  assert.equal(today().plan, undefined);
  assert.equal(categoryState(food(), s().spends, new Date(s().demoClock)).left, before + 1200);
  s().takeBack('skip', skipped);
  assert.equal(today().plan?.amount, 1200);
});

test('a lunch on the day of a planned dinner leaves the dinner alone', () => {
  s().plan({ item: 'dinner', amount: 1200, categoryId: 'food', on: '2026-12-28' });
  s().setDemoClock('2026-12-28T14:00:00');
  const plan = () => s().spends.find((x) => x.source === 'plan')?.amount;
  s().buy({ ...intent('Lunch', 500), categoryId: 'food' });
  assert.equal(plan(), 1200);
  // A dish, or a shop's name from the bank, can still be the dinner.
  s().buy({ ...intent('Pizza', 1100), categoryId: 'food' });
  assert.equal(plan(), undefined);
});

test('skipping a planned dinner undoes all of its plan, and undoing the skip puts all of it back', () => {
  const world = () => ({ limits: s().categories.map((c) => c.limit), spends: s().spends.map((x) => x.id).sort(), held: useJobs.getState().watches.map((w) => `${w.item.query} ${w.from}`).sort(), live: useDid.getState().log.filter((d) => !d.undone).length });
  const { steps } = makeRoom({ item: 'Dinner', amount: 1200, categoryId: 'food', on: new Date(2026, 11, 31) }, { categories: s().categories, spends: s().spends, watches: useJobs.getState().watches }, new Date(s().demoClock));
  assert.deepEqual(steps.map((x) => x.do), ['move', 'hold', 'set_aside']);
  const before = world();
  useDid.getState().doIt('food', steps);
  const planned = world();
  s().setDemoClock('2026-12-31T19:00:00');
  const skipped = s().skip({ ...intent('Dinner', 1200), categoryId: 'food' });
  assert.deepEqual(world(), before);
  s().takeBack('skip', skipped);
  assert.deepEqual(world(), planned);
});

test('an app left open over the end of the month settles when it comes back to the front', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 31, 22) });
  realPerson();
  const limits = () => s().categories.map((c) => c.limit);
  const usual = limits();
  useDid.getState().doIt('food', [{ do: 'move', from: 'shopping', to: 'food', amount: 300, leaves: 0 }]);
  assert.notDeepEqual(limits(), usual);
  t.mock.timers.setTime(+new Date(2027, 0, 1, 9));
  (globalThis as unknown as { woken: ((state: string) => void)[] }).woken.forEach((f) => f('active'));
  assert.deepEqual(limits(), usual);
});

test('budgets planned for a month wait for it, start over money that was lent, and can be taken back', (t) => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 28, 22) });
  realPerson();
  const limits = () => Object.fromEntries(s().categories.map((c) => [c.id, c.limit]));
  const was = limits();
  const wake = () => (globalThis as unknown as { woken: ((state: string) => void)[] }).woken.forEach((f) => f('active'));
  const id = useDid.getState().doIt('month', [{ do: 'budgets', month: '2027-01', limits: { food: 4100, shopping: 2300 }, was }]);
  useDid.getState().doIt('food', [{ do: 'move', from: 'shopping', to: 'food', amount: 300, leaves: 0 }]);
  wake();
  assert.equal(limits().food, was.food + 300);
  t.mock.timers.setTime(+new Date(2027, 0, 1, 9));
  wake();
  assert.deepEqual(limits(), { ...was, food: 4100, shopping: 2300 });
  const again = useDid.getState().undo(id);
  assert.deepEqual(limits(), was);
  again();
  assert.equal(limits().food, 4100);
});

test('a refund and the thing bought reach a payment already in the ledger, and one undo covers the whole import', async () => {
  s().leaveDemo();
  s().finishSetup(false);
  s().setReadMessages(true);
  const at = Date.now() - 3 * 86_400_000;
  const read = (...rows: [from: string, text: string, at: number][]) => importMessages(useStore.getState, async () => rows.map(([from, text, at]) => ({ from, text, at })));
  await read(['VM-HDFCBK-S', 'Spent Rs.1249 On HDFC Bank Card 1234 At MYNTRA', at]);
  const before = s().spends;
  await read(['VM-MYNTRA-S', 'Shipped: Your Denim Jacket has been shipped.', at + 60_000], ['VM-ICICIT-S', 'MYNTRA refund of Rs 249.00 credited to your ICICI Bank Credit Card XX1234.', Date.now()]);
  assert.deepEqual(s().spends.map((x) => [x.merchant, x.amount, x.item]), [['Myntra', 1000, 'Denim Jacket']]);
  assert.equal(categoryState(s().categories.find((c) => c.id === 'shopping')!, s().spends, new Date(at)).spent, 1000);
  const after = s().spends;
  const undo = undoable(() => s().importSpends([], undefined, () => before));
  undo();
  assert.deepEqual(s().spends, after);
});

test('one import writes the store once, and unchanged facts write nothing', async () => {
  const writes = (globalThis as unknown as { writes: Record<string, number> }).writes;
  const reset = () => { for (const k of Object.keys(writes)) delete writes[k]; };
  realPerson();
  s().setReadMessages(true);
  const at = Date.now() - 60_000;
  reset();
  await importMessages(useStore.getState, async () => [
    { rowId: 'r1', from: 'VM-HDFCBK-S', at, text: 'Rs.420.00 debited from a/c **4321 to SWIGGY via UPI Ref 612345678901. Avl Bal Rs.52,400.00' },
  ]);
  assert.equal(writes.spendiq, 1, 'payments, bank balance and checkpoint are saved in one write');
  reset();
  s().tell([{ kind: 'balance', account: 'HDFC', at: new Date(at).toISOString().slice(0, 19), amount: 52400 }]);
  about().refresh();
  assert.equal(writes.spendiq ?? 0, 0, 'identical bank fact skips writing the ledger');
  assert.equal(writes['spendiq-about'] ?? 0, 0, 'unchanged noticed habits skip writing about');
});

test('remembered sums reflect a new payment, a changed budget, and a new day at once', () => {
  const t1 = new Date(s().demoClock);
  const w1 = world();
  assert.equal(world(), w1, 'world() keeps the same reference when nothing changed');
  const cards1 = nowCards(w1, t1);
  assert.equal(nowCards({ ...w1 }, t1), cards1, 'nowCards shares its result across fresh Ledger wrappers');
  const ins1 = insightsOf(w1, t1);
  assert.equal(insightsOf({ ...w1 }, t1), ins1, 'insightsOf shares its result across fresh Ledger wrappers');
  const food = () => s().categories.find((c) => c.id === 'food')!;
  const beforeCum = cumulative(s().categories, s().spends, t1).at(-1)!;
  const beforeCount = countable(s().spends, t1).length;
  const beforeBank = accountsNow(s().told, s().spends, t1).inBank!;

  // Adding a payment immediately invalidates world(), cumulative, countable, accountsNow, moneyNow and nowCards.
  s().buy({ item: 'Biryani', amount: 500, categoryId: 'food', heard: '' });
  const w2 = world();
  assert.notEqual(w2, w1);
  assert.equal(cumulative(s().categories, s().spends, t1).at(-1), beforeCum + 500);
  assert.equal(countable(s().spends, t1).length, beforeCount + 1);
  assert.equal(accountsNow(s().told, s().spends, t1).inBank, beforeBank - 500);
  assert.notEqual(nowCards(w2, t1), cards1);

  // Changing a budget limit immediately shows in moneyNow and categoryState.
  const freeBefore = moneyNow(s(), t1).free!.free;
  s().resize(food().id, 1000);
  assert.equal(moneyNow(s(), t1).free!.free, freeBefore - 1000);

  // Keeping money for a day to come takes it out of its budget, and never makes more of it free.
  const before = moneyNow(s(), t1).free!.free;
  s().plan({ item: 'Dinner', amount: 700, categoryId: food().id, on: dayKey(t1) });
  assert.ok(moneyNow(s(), t1).free!.free <= before);

  // Moving to the next month immediately shows empty month totals.
  const nextMonth = new Date(t1.getFullYear(), t1.getMonth() + 1, 2, 10, 0);
  assert.equal(countable(s().spends, nextMonth).length, 0);
  assert.equal(cumulative(s().categories, s().spends, nextMonth).at(-1), 0);
});

test('a skip counts from the first tap, takes an amount later, and one visit is one skip', () => {
  const before = s().skips.length;
  const id = s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
  const mine = () => s().skips.find((x) => x.id === id);
  assert.deepEqual([mine()?.amount, mine()?.goal], [0, 0]);
  assert.equal(s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' }), id);
  assert.equal(s().skips.length, before + 1);
  s().priceSkip(id, { amount: 400, range: { from: 300, to: 500 } });
  assert.deepEqual([mine()?.amount, mine()?.range], [400, { from: 300, to: 500 }]);
  s().priceSkip(id, { amount: 420 });
  assert.deepEqual([mine()?.amount, mine()?.range], [420, undefined], 'a typed amount is no longer a range');
});

test('a skip that turns out to have cost less keeps only that in the wallet, and its budget gets the rest back', () => {
  const id = s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
  const at = () => ({ limit: s().categories.find((c) => c.id === 'food')!.limit, sent: s().skips.find((x) => x.id === id)?.goal, wallet: s().goal.wallet!.find((r) => r.id === id)?.amount });
  const usual = at().limit;
  s().priceSkip(id, { amount: 500 });
  useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'food', amount: 500, goal: 'Goa trip' }]);
  s().priceSkip(id, { amount: 700 });
  assert.deepEqual(at(), { limit: usual - 500, sent: 500, wallet: 500 }, 'a higher price moves nothing by itself');
  s().priceSkip(id, { amount: 200 });
  assert.deepEqual(at(), { limit: usual - 200, sent: 200, wallet: 200 });
  const undo = removeSkip(id);
  assert.equal(at().limit, usual);
  undo();
  assert.deepEqual(at(), { limit: usual - 200, sent: 200, wallet: 200 });
  s().priceSkip(id, { amount: 0 });
  assert.deepEqual(at(), { limit: usual, sent: 0, wallet: undefined });
});

test('three orders of one price in one minute are three payments, whatever was skipped between them', async () => {
  const { samePayment } = await import('./store.ts');
  const spent = () => categoryState(s().categories.find((c) => c.id === 'food')!, s().spends, new Date(s().demoClock)).spent;
  const bank = () => accountsNow(s().told, s().spends, new Date(s().demoClock)).inBank!;
  const [food, had] = [spent(), bank()];
  for (const n of [1, 2, 3]) {
    const id = s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
    s().priceSkip(id, { amount: 400 });
    useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'food', amount: 200, goal: 'Goa trip' }]);
    s().importSpends([{ id: `order-${n}`, ref: `65420011830${n}`, at: s().demoClock, merchant: 'Swiggy', amount: 500, categoryId: 'food', source: 'sms', how: 'upi', account: 'IDFC First' }]);
    assert.deepEqual([spent() - food, had - bank(), s().skips.some((x) => x.id === id), s().goal.wallet!.some((r) => r.id === id), samePayment(s())], [500 * n, 500 * n, false, false, undefined]);
  }
  assert.equal(s().categories.find((c) => c.id === 'food')!.limit, 6000);
});

test('removing a skip can be undone, with what of it went to the goal', () => {
  const id = s().skip(intent('Jacket', 500));
  const limit = () => s().categories.find((c) => c.id === 'groceries')!.limit;
  const usual = limit();
  useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'groceries', amount: 300, goal: 'Goa trip' }]);
  const undo = removeSkip(id);
  assert.deepEqual([s().skips.some((x) => x.id === id), limit()], [false, usual]);
  undo();
  assert.deepEqual([s().skips.find((x) => x.id === id)?.goal, limit()], [300, usual - 300]);
});

test('what a skip put in the wallet comes out again when they buy it after all, and the budget is as it was', () => {
  realPerson();
  const at = (time: string) => `2026-12-26T${time}:00`;
  const day = new Date(at('12:00'));
  const plan = { id: 'plan', at: '2026-12-29T18:00:00', merchant: 'Lunch', amount: 300, categoryId: 'food', source: 'plan' as const };
  useStore.setState({
    demo: true, demoClock: at('10:00'), spends: [plan], skips: [], categories: s().categories.map((c) => ({ ...c, limit: c.id === 'food' ? 500 : 0 })),
    told: [{ kind: 'balance', account: 'HDFC', at: at('09:00'), amount: 5100 }], goal: { id: 'g', name: 'Goa trip', target: 20_000, startedOn: '2026-11-01', planDays: 200, wallet: [{ id: 'w', at: '2026-12-01T10:00:00', amount: 2000, by: 'free' }] }, profile: { ...s().profile, rent: undefined, cushion: 2000 },
  });
  const row = () => { const f = moneyNow({ ...world(), told: s().told }, day).free!; return [f.bank, f.budgets, f.goal, f.cushion, f.free]; };
  assert.deepEqual(row(), [5100, 500, 2000, 2000, 600]);
  const id = s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
  s().priceSkip(id, { amount: 600 });
  assert.deepEqual(row(), [5100, 500, 2000, 2000, 600], 'a skip adds nothing by itself');
  useDid.getState().doIt('goal', [{ do: 'save', skipId: id, from: 'food', amount: 200, goal: 'Goa trip' }]);
  assert.deepEqual(row(), [5100, 300, 2200, 2000, 600]);
  s().importSpends([{ id: 'bought', at: at('11:00'), merchant: 'Swiggy', amount: 600, categoryId: 'food', source: 'sms', account: 'HDFC' }]);
  assert.deepEqual([s().skips.length, ...row()], [0, 4500, 300, 2000, 2000, 200]);
});

test('a goal from before the wallet keeps its name, amount, day and picture, and starts with what they really gave it', async () => {
  const storage = (await import('@react-native-async-storage/async-storage')).default;
  realPerson();
  s().buy(intent('Tea', 40));
  const saved = JSON.parse((await storage.getItem('spendiq'))!);
  const goal = { name: 'Goa trip', target: 22_000, startedOn: '2026-10-01', planDays: 150, picture: 'data:image/png;base64,AA' };
  const skip = (id: string, amount: number, goal: number, categoryId = 'food') => ({ id, at: '2026-11-02T10:00:00', item: 'Pizza', amount, categoryId, goal });
  const skips = [skip('a', 400, 400), skip('b', 300, 0), skip('sweep-2026-10', 1500, 1500, ''), skip('extra', 900, 900, '')];
  await storage.setItem('spendiq', JSON.stringify({ state: { ...saved.state, goal, skips }, version: 0 }));
  await useStore.persist.rehydrate();
  const { wallet, ...rest } = s().goal;
  assert.deepEqual(rest, goal);
  assert.deepEqual(wallet!.map((r) => [r.id, r.amount, r.by]), [['a', 400, 'skip'], ['left-2026-10', 1500, 'left'], ['extra', 900, 'free']]);
  assert.deepEqual(s().skips.map((x) => x.id), ['a', 'b'], 'what was never a skip is no longer one');
  assert.equal(goalState(world(), new Date('2026-12-26T12:00:00')).promised, 2800);
});

test('a finished goal is remembered, and its money is free again', () => {
  realPerson();
  useStore.setState({ demo: true, demoClock: '2026-12-26T12:00:00', spends: [], categories: s().categories.map((c) => ({ ...c, limit: 0 })), told: [{ kind: 'balance', account: 'HDFC', at: '2026-12-26T09:00:00', amount: 9000 }], profile: { ...s().profile, rent: undefined, cushion: undefined }, goal: { id: 'g', name: 'Shoes', target: 3000, startedOn: '2026-11-01', planDays: 90, wallet: [{ id: 'w', at: '2026-12-01T10:00:00', amount: 3000, by: 'free' }] } });
  const free = () => moneyNow({ ...world(), told: s().told }, new Date('2026-12-26T12:00:00')).free!.free;
  assert.equal(free(), 6000);
  s().finishGoal();
  assert.deepEqual([free(), s().pastGoals.at(-1)?.name, s().goal.target], [9000, 'Shoes', 0]);
});

test('a payment at the shop takes the skip back in the same import', () => {
  const id = s().skipShop({ item: 'Swiggy', categoryId: 'food', shop: 'Swiggy' });
  const row = (merchant: string) => ({ id: `late-${merchant}`, at: s().demoClock, merchant, amount: 330, categoryId: 'food', source: 'sms' as const });
  s().importSpends([row('Zomato')]);
  assert.ok(s().skips.some((x) => x.id === id));
  s().importSpends([row('Swiggy')]);
  assert.ok(!s().skips.some((x) => x.id === id));
});

test('skips saved before there were ranges still load, beside new ones', async () => {
  const old = { id: 'old', at: '2026-12-03T21:00:00', item: 'Dinner order', amount: 349, categoryId: 'food' };
  useStore.setState({ skips: [old, { ...old, id: 'new', amount: 500, range: { from: 500 }, shop: 'Swiggy', goal: 0 }] });
  await useStore.persist.rehydrate();
  assert.deepEqual(s().skips.map((x) => [x.id, x.amount, x.range?.from]), [['old', 349, undefined], ['new', 500, 500]]);
  // The sample's own skips learn their shop, or none of its nudges would seem to have worked.
  useStore.setState({ skips: [{ ...old, id: 'demo-s0' }] });
  await useStore.persist.rehydrate();
  assert.equal(s().skips[0].shop, 'Swiggy');
});

test('Chanakya says a range as about, and counts a skip without an amount', () => {
  const one = { id: 'a', at: '2026-12-26T20:00:00', item: 'Swiggy', shop: 'Swiggy', categoryId: 'food', goal: 0, amount: 400, range: { from: 300, to: 500 } };
  const none = { ...one, id: 'b', amount: 0, range: undefined };
  const said = (...skips: (typeof one | typeof none)[]) => { useStore.setState({ skips }); const a = skippedAnswer('food', world() as never, new Date(s().demoClock), 'en-IN'); return [a.headline, a.after, a.lines]; };
  assert.deepEqual(said(one), ['₹400', 'or so kept by skipping food this month', ['Swiggy, about ₹400']]);
  assert.deepEqual(said(one, none), ['₹400', 'or more kept by skipping food this month', ['Swiggy, about ₹400', 'Swiggy, No amount']]);
  assert.equal(said(none)[0], '1 skip in December');
});
