import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type { Lang } from '../../core/types.ts';

// The stores are the real ones. Only the phone under them is replaced.
const PHONE: Record<string, string> = {
  'react-native': 'export const AppState = { addEventListener: () => ({ remove() {} }) };',
  '@react-native-async-storage/async-storage': 'const m = new Map(); export default { getItem: async (k) => m.get(k) ?? null, setItem: async (k, v) => void m.set(k, v), removeItem: async (k) => void m.delete(k) };',
};
registerHooks({ resolve: (name, context, next) => (PHONE[name] ? { url: `data:text/javascript,${encodeURIComponent(PHONE[name])}`, shortCircuit: true } : next(name, context)) });
const { useStore } = await import('../../state/store.ts');
const { useAbout } = await import('../../state/about.ts');
while (![useStore, useAbout].every((s) => s.persist.hasHydrated())) await new Promise((r) => setTimeout(r, 1));
const { saveFirstRun } = await import('./save.ts');
const { goalState, hasGoal, missingStart, weigh } = await import('../../core/money.ts');
const { ideasFor, nowCards } = await import('../../brain/now.ts');
const { answer } = await import('../../core/ask.ts');
const { nudgeForNow } = await import('../../nudges/plan.ts');

const s = () => useStore.getState();
const skipGoal = (lang: Lang = 'en-IN') => {
  s().leaveDemo();
  s().setProfile({ lang });
  saveFirstRun({ chose: [], said: [], spends: [], wrong: [], readMessages: false });
};
const tomorrow = (hour: number) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, hour); };

test('skipping the goal leaves none, and nobody is told they saved towards one', () => {
  skipGoal();
  assert.equal(hasGoal(s().goal), false);
  assert.ok(!useAbout.getState().book.facts.some((f) => f.key === 'goal'));
  s().skip({ item: 'Biryani', amount: 500, categoryId: 'food', heard: '' });
  const day = tomorrow(12);
  assert.equal(goalState(s().goal, s().skips, day).saved, 0);
  const v = weigh(500, s().categories[0], s().spends, s().profile, s().goal, s().skips, day);
  assert.deepEqual([v.daysCloser, v.completesGoal], [0, false]);
});

test('with no goal, every card, question, answer and nudge stands without one, in each language', () => {
  for (const lang of ['en-IN', 'hi-IN', 'mr-IN'] as Lang[]) {
    skipGoal(lang);
    const i = { item: 'Jacket', amount: 500, categoryId: 'food', heard: '' };
    s().skip(i);
    s().wait(i);
    // Joined long ago, so nothing asks for the missing start of the month.
    const l = { ...s(), joinedOn: '2026-01-01' };
    const lines: string[] = [];
    for (let h = 0; h < 48; h++) {
      const at = new Date(tomorrow(0).getTime() + (h - 24) * 3_600_000);
      for (const ledger of [l, { ...l, skips: [], wishes: [] }]) {
        const cards = nowCards(ledger, at);
        assert.ok(cards.length, `Home has no card at ${h}`);
        assert.ok(cards.every((k) => k.kind !== 'milestone' && !(k.action?.do.kind === 'open' && k.action.do.route === '/goal')));
        lines.push(...cards.flatMap((k) => [k.why, k.title, k.body]), ...ideasFor(ledger, at));
      }
    }
    const far = answer({ kind: 'goal' }, l, tomorrow(12), lang);
    const nudge = nudgeForNow(l, new Date(tomorrow(12).getTime() + 86_400_000));
    lines.push(far.headline, far.text, answer({ kind: 'unknown' }, l, tomorrow(12), lang).text, nudge?.title ?? '', nudge?.body ?? '');
    assert.ok(nudge);
    assert.equal(far.fraction, 0);
    for (const line of lines) assert.ok(!/undefined|NaN|Infinity|  /.test(line), line);
  }
});

test('a goal chosen later starts that day, and without a date it is not a goal yet', () => {
  skipGoal();
  useStore.setState((x) => ({ goal: { ...x.goal, startedOn: '2026-01-01' } }));
  const { tell } = useAbout.getState();
  tell([{ key: 'goal', value: { name: 'Bike', amount: 20000 } }], 'said');
  assert.equal(hasGoal(s().goal), false);
  const by = `${new Date().getFullYear() + 1}-12-31`;
  tell([{ key: 'goal', value: { name: 'Bike', amount: 20000, by } }], 'said');
  assert.deepEqual([hasGoal(s().goal), s().goal.name, goalState(s().goal, s().skips, new Date()).saved], [true, 'Bike', 0]);
});

test('choosing a goal later does not look like joining later', () => {
  const now = new Date(2026, 11, 20, 12);
  const goal = { name: 'Bike', target: 20000, planDays: 100, startedOn: '2026-12-20' };
  assert.equal(missingStart({ goal, spends: [], joinedOn: '2026-11-02' }, now), false);
  assert.equal(missingStart({ goal, spends: [], joinedOn: '2026-12-12' }, now), true);
  assert.equal(missingStart({ goal, spends: [] }, now), true);
  skipGoal();
  assert.ok(s().joinedOn);
  s().leaveDemo();
  assert.equal(s().joinedOn, undefined);
});
