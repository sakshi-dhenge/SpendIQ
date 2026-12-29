import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { NowCard } from '../brain/now.ts';
import type { Lang } from '../core/types.ts';

const PHONE: Record<string, string> = {
  'expo-router': 'export const router = { push() {} };',
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { nowCards } = await import('../brain/now.ts');
const { answer } = await import('../core/ask.ts');
const { categoryState } = await import('../core/money.ts');
const { goalState } = await import('../core/goal.ts');
const { makeRoom } = await import('../core/plan.ts');
const { planNudges, nudgeForNow } = await import('../nudges/plan.ts');
const { useDid, world } = await import('../state/did.ts');
const { useJobs } = await import('../state/jobs.ts');
const { useRepeatChoices } = await import('../state/repeats.ts');
const { useStore, now } = await import('../state/store.ts');
const { act, decideWish } = await import('./act.ts');
const { andBack, justDid, useJustDid } = await import('../state/justDid.ts');
while (![useStore, useDid, useJobs, useRepeatChoices].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));

const s = () => useStore.getState();
const goTo = (at: string) => s().setDemoClock(`${at}:00`);
const card = (kind: NowCard['kind']) => nowCards(world(), now()).find((k) => k.kind === kind);
/** Everything money can be in, whatever order its rows are in. */
const money = () => ({
  limits: s().categories.map((c) => [c.id, c.limit]),
  spends: [...s().spends].sort((a, b) => a.id.localeCompare(b.id)),
  skips: s().skips,
  held: useJobs.getState().watches.map((w) => [w.item.query, w.from]).sort(),
  done: useDid.getState().log.filter((d) => !d.undone).length,
});
const planDinner = () => {
  const plan = makeRoom({ item: 'Dinner', amount: 1200, categoryId: 'food', on: new Date(2026, 11, 31) }, { categories: s().categories, spends: s().spends, watches: useJobs.getState().watches }, now());
  useDid.getState().doIt('food', plan.steps);
};
const press = (kind: NowCard['kind'], which: number, amount = 1030) => {
  const k = card(kind);
  const it = (k?.choices ?? (k?.action && [k.action]))?.at(which)?.do;
  assert.ok(it, `no ${kind} card`);
  return act(it.kind === 'how_much' ? { kind: 'came_to', spendId: it.spendId, amount } : it);
};

beforeEach(() => { s().leaveDemo(); s().finishSetup(true); });

test('everything a card does to money can be taken back, and leaves no trace', () => {
  const bought = () => s().buy({ item: 'Dinner', amount: 500, categoryId: 'food', heard: '' });
  const bank = () => s().importSpends([{ id: 'bank', source: 'sms', at: s().spends.at(-1)!.at, amount: 500, merchant: 'Pharmacy', categoryId: 'other' }]);
  const cases: [string, NowCard['kind'], number, () => void][] = [
    ['the plan is off, on the day', 'plan_day', 0, () => { planDinner(); goTo('2026-12-31T12:00'); }],
    ['it came to the same', 'after_plan', 2, () => { planDinner(); goTo('2027-01-01T08:00'); }],
    ['it came to something else', 'after_plan', 1, () => { planDinner(); goTo('2027-01-01T08:00'); }],
    ['it didn’t happen', 'after_plan', 0, () => { planDinner(); goTo('2027-01-01T08:00'); }],
    ['a budget is covered from another', 'over', 0, () => { s().buy({ item: 'Party', amount: 1000, categoryId: 'food', heard: '' }); }],
    ['December goes to the goal', 'left', 1, () => goTo('2027-01-01T08:00')],
    ['one payment, not two', 'same', 1, () => { bought(); bank(); }],
    ['two payments', 'same', 0, () => { bought(); bank(); }],
  ];
  for (const [what, kind, which, before] of cases) {
    s().resetDemo();
    before();
    const was = money();
    const undo = press(kind, which);
    assert.notDeepEqual(money(), was, what);
    assert.equal(card(kind), undefined, `${what}: it is settled`);
    // Something bought in between must survive the undo.
    const tea = s().buy({ item: 'Tea', amount: 20, categoryId: 'food', heard: '' });
    undo!();
    assert.ok(s().spends.some((x) => x.id === tea), what);
    s().takeBack('buy', tea);
    assert.deepEqual(money(), was, what);
    assert.ok(card(kind), `${what}: it is asked again`);
  }
});

test('calling a plan off sends borrowed money home and lets what was held go', () => {
  const start = money();
  planDinner();
  assert.notDeepEqual(money().limits, start.limits);
  goTo('2026-12-31T12:00');
  press('plan_day', 0);
  assert.deepEqual([money().limits, money().spends, money().held], [start.limits, start.spends, start.held]);
});

test('a dinner that didn’t happen comes back to December, and January keeps its whole budget', () => {
  const limits = money().limits;
  planDinner();
  goTo('2027-01-01T08:00');
  assert.equal(card('left'), undefined);
  const undo = press('after_plan', 0)!;
  assert.deepEqual([card('left')?.title, money().limits], ['December finished with ₹4,190 left', limits]);
  undo();
  assert.deepEqual(money().limits, limits);
});

test('money already sent to the goal is not offered again at the end of the month', () => {
  const skipId = s().skip({ item: 'Biryani', amount: 500, categoryId: 'food', heard: '' });
  useDid.getState().doIt('goal', [{ do: 'save', skipId, from: 'food', amount: 500, goal: 'Goa trip' }]);
  goTo('2027-01-01T08:00');
  assert.equal(card('left')?.title, 'December finished with ₹3,690 left');
});

test('what December left is given once, leaves January alone, and shows in what was done', () => {
  goTo('2027-01-01T08:00');
  const goal = () => goalState(world(), now()).saved;
  const [limits, saved, skips] = [money().limits, goal(), card('kept')];
  const undo = press('left', 1)!;
  assert.deepEqual([goal() - saved, money().limits, card('left'), card('kept')], [4190, limits, undefined, skips]);
  const { log } = useDid.getState();
  assert.deepEqual(answer({ kind: 'did' }, { ...s(), log }, now()).lines, ['₹4,190 is in your virtual wallet for Goa trip']);
  undo();
  assert.equal(goal(), saved);
  press('left', 0);
  assert.deepEqual([card('left'), goal()], [undefined, saved]);
});

test('covering a budget is listed, and ends with the month', () => {
  const limits = money().limits;
  s().buy({ item: 'Party', amount: 1000, categoryId: 'food', heard: '' });
  press('over', 0);
  assert.equal(categoryState(s().categories[0], s().spends, now()).left, 0);
  assert.equal(useDid.getState().log.length, 1);
  goTo('2027-01-02T08:00');
  assert.deepEqual(money().limits, limits);
});

test('if the bank already told us about the dinner under another name, it is asked once, not counted twice', () => {
  planDinner();
  goTo('2026-12-31T21:00');
  s().importSpends([{ id: 'bank', source: 'sms', at: '2026-12-31T20:40:00', amount: 1200, merchant: 'Hotel Sagar', categoryId: 'other' }]);
  goTo('2027-01-01T08:00');
  press('after_plan', 2);
  assert.equal(card('same')?.body, 'Hotel Sagar and Dinner, ₹1,200 each, on 31 December.');
  press('same', 1);
  assert.equal(s().spends.filter((x) => x.amount === 1200 && x.at.startsWith('2026-12-31')).length, 1);
});

test('all of it can be said in Hindi and Marathi, with nothing left in English', () => {
  const names = /Goa trip|Dinner|Biryani|Party|Sweet shop|Zoravia|Video streaming|Pharmacy|Jacket|Amazon|Decathlon|Zepto|UPI|AutoPay/g;
  const seen = new Set<string>();
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) {
    s().resetDemo();
    s().setProfile({ lang });
    const look = () => {
      const cards = nowCards(world(), now());
      const nudges = [...planNudges(world(), now()), nudgeForNow(world(), now())].flatMap((n) => (n ? [n] : []));
      cards.forEach((k) => seen.add(k.kind));
      nudges.forEach((n) => seen.add(n.about.split('-')[0]));
      for (const line of [...cards.flatMap((k) => [k.why, k.title, k.body, k.action?.label ?? '', ...(k.choices ?? []).map((c) => c.label)]), ...nudges.flatMap((n) => [n.title, n.body])]) {
        assert.doesNotMatch(line, /undefined|NaN|  /, line);
        if (lang !== 'en-IN') assert.doesNotMatch(line.replace(names, ''), /[A-Za-z]/, `${lang}: ${line}`);
      }
    };
    look();
    s().wait({ item: 'Jacket', amount: 900, categoryId: 'shopping', heard: '' });
    const skipId = s().skip({ item: 'Biryani', amount: 300, categoryId: 'food', heard: '' });
    look();
    const saved = useDid.getState().doIt('goal', [{ do: 'save', skipId, from: 'food', amount: 300, goal: 'Goa trip' }]);
    look();
    useDid.getState().undo(saved);
    planDinner();
    s().buy({ item: 'Party', amount: 900, categoryId: 'food', heard: '' });
    s().importSpends([{ id: 'bank', source: 'sms', at: s().spends.at(-1)!.at, amount: 900, merchant: 'Pharmacy', categoryId: 'other' }, { id: 'odd', source: 'sms', at: s().spends.at(-1)!.at, amount: 700, merchant: 'Zoravia', categoryId: 'other', needsReview: true }]);
    for (const at of ['2026-12-27T12:00', '2026-12-28T00:30', '2026-12-30T19:00', '2026-12-31T19:00', '2027-01-01T08:00']) { goTo(at); look(); }
    press('after_plan', 2);
    look();
    s().setGoal({ target: 3000 });
    look();
  }
  for (const kind of ['after_plan', 'wish', 'plan_day', 'over', 'risk_hour', 'debit', 'same', 'left', 'kept', 'watch', 'reached', 'review', 'plan', 'month', 'budget']) assert.ok(seen.has(kind), `never saw ${kind}`);
});

test('undo takes out only what it did, and leaves what came after', () => {
  const [food, shopping] = ['food', 'shopping'].map((id) => () => s().categories.find((k) => k.id === id)!);
  const was = food().limit;
  const undo = andBack(useStore, () => s().saveCategory({ ...food(), limit: was + 1000 }));
  s().saveCategory({ ...shopping(), limit: 9000 });
  undo();
  assert.deepEqual([food().limit, shopping().limit], [was, 9000]);
  // Edited by hand since, so it is theirs now.
  const again = andBack(useStore, () => s().saveCategory({ ...food(), limit: was + 1000 }));
  s().saveCategory({ ...food(), limit: 7777 });
  again();
  assert.equal(food().limit, 7777);
  // The same for choices kept by name.
  useRepeatChoices.setState({ choices: { gym: { cancelled: '2026-12-26' } } });
  const back = andBack(useRepeatChoices, () => useRepeatChoices.setState((x) => ({ choices: { ...x.choices, music: { kept: '2027-01-09' } } })));
  useRepeatChoices.setState((x) => ({ choices: { ...x.choices, gym: {} } }));
  back();
  assert.deepEqual(useRepeatChoices.getState().choices, { gym: {} });
});

test('taking back a wish that was bought or skipped keeps payments that arrived since, and moves money once', () => {
  goTo('2026-12-26T18:00');
  planDinner();
  goTo('2026-12-31T19:00');
  s().wait({ item: 'Dinner', amount: 1200, categoryId: 'food', heard: '' });
  for (const how of ['skip', 'buy'] as const) {
    const before = money();
    const undo = decideWish(s().wishes.at(-1)!, how);
    s().importSpends([{ id: `bank-${how}`, at: '2026-12-31T19:01:00', merchant: 'Metro', amount: 40, categoryId: 'travel', source: 'sms' }]);
    undo();
    const after = money();
    assert.deepEqual({ ...after, spends: after.spends.filter((x) => x.id !== `bank-${how}`) }, before);
    assert.ok(after.spends.some((x) => x.id === `bank-${how}`));
    assert.equal(s().wishes.length, 1);
    useStore.setState({ spends: s().spends.filter((x) => x.id !== `bank-${how}`) });
  }
});

test('the way back is gone once the month it belongs to is', () => {
  justDid('Done', () => assert.fail('undone in another month'));
  s().leaveDemo();
  s().finishSetup(false);
  assert.equal(useJustDid.getState().said, undefined);
});
