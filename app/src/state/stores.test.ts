import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { beforeEach, test } from 'node:test';
import type { Intent } from '../core/types.ts';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('./store.ts');
const { useAbout } = await import('./about.ts');
const { useQuestion } = await import('./question.ts');
const { useJobs } = await import('./jobs.ts');
const stores = [useStore, useAbout, useQuestion, useJobs];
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
    useJobs.getState().follow('milk', false);
    if (back) {
      s().leaveDemo();
      assert.deepEqual(about().book, { facts: [], removed: [], asked: [] });
    }
    s().finishSetup(false);
    about().tell([{ key: 'payday', value: 5 }], 'said');
    assert.deepEqual([about().book.facts.map((f) => f.key), about().book.asked, about().verdicts], [['payday'], [], []]);
    assert.equal(useQuestion.getState().shown, undefined);
    assert.deepEqual([useJobs.getState().stopped, useJobs.getState().watches, useJobs.getState().sample], [[], [], false]);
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
    s().setProfile({ monthlyHours: 200 });
    assert.equal(has(key), false, id);
    s().setProfile({ monthlyHours: profile.monthlyHours });
    undo();
    assert.deepEqual([about().book, s().profile, s().goal], [book, profile, goal], id);
  }
});
