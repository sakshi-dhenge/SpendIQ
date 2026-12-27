import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayKey } from '../core/money.ts';
import type { Did, Step } from '../core/plan.ts';
import { useJobs } from './jobs.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = { log: Did[]; /** What they asked us to stop bringing up: a budget's id, or "goal". */ quiet: string[]; /** The last day the app pointed out a habit, by which one. */ said: Record<string, string>; sample: boolean };
type Actions = {
  /** Makes every change of a plan at once. */
  doIt(about: string, steps: Step[]): string;
  undo(id: string): void;
  hush(about: string, on?: boolean): void;
  say(what: string): void;
};

const KEEP = 200;
const empty: Data = { log: [], quiet: [], said: {}, sample: false };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useDid = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...empty,
      doIt: (about, steps) => {
        const main = useStore.getState();
        let spendId: string | undefined;
        for (const s of steps) {
          if (s.do === 'move') main.moveLimit(s.from, s.to, s.amount);
          else if (s.do === 'hold') useJobs.getState().watch({ item: s.watch.item, limit: s.watch.limit, from: s.until });
          else if (s.do === 'save') { main.markGoal(s.skipId, s.amount); main.resize(s.from, -s.amount); }
          else spendId = main.plan({ item: s.item, amount: s.amount, categoryId: s.categoryId, on: s.on });
        }
        const did: Did = { id: newId(), at: now().toISOString(), about, steps, ...(spendId && { spendId }) };
        set((x) => ({ log: [...x.log, did].slice(-KEEP) }));
        return did.id;
      },
      undo: (id) => {
        const did = get().log.find((d) => d.id === id);
        if (!did || did.undone) return;
        const main = useStore.getState();
        for (const s of did.steps) {
          if (s.do === 'move' && !did.settled) main.moveLimit(s.to, s.from, s.amount);
          else if (s.do === 'save') { main.markGoal(s.skipId, 0); if (!did.settled) main.resize(s.from, s.amount); }
          else if (s.do === 'hold') useJobs.getState().watch({ item: s.watch.item, limit: s.watch.limit, from: s.watch.from });
        }
        if (did.spendId) main.takeBack('buy', did.spendId);
        set((x) => ({ log: x.log.map((d) => (d.id === id ? { ...d, undone: true } : d)) }));
      },
      hush: (about, on = true) => set((x) => ({ quiet: on ? [...new Set([...x.quiet, about])] : x.quiet.filter((q) => q !== about) })),
      say: (what) => set((x) => ({ said: { ...x.said, [what]: dayKey(now()) } })),
    }),
    { name: 'spendiq-did', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ log, quiet, said, sample }) => ({ log, quiet, said, sample }) },
  ),
);

/** Money that left a budget, for another one or for the goal, was that month's money. In the next, each has its usual size again. */
function endMonth() {
  const month = dayKey(now()).slice(0, 7);
  const over = useDid.getState().log.filter((d) => !d.undone && !d.settled && dayKey(new Date(d.at)).slice(0, 7) < month && d.steps.some((s) => s.do === 'move' || s.do === 'save'));
  if (!over.length) return;
  const ids = new Set(over.map((d) => d.id));
  useDid.setState((x) => ({ log: x.log.map((d) => (ids.has(d.id) ? { ...d, settled: true } : d)) }));
  const { moveLimit, resize } = useStore.getState();
  for (const s of over.flatMap((d) => d.steps)) {
    if (s.do === 'move') moveLimit(s.to, s.from, s.amount);
    else if (s.do === 'save') resize(s.from, s.amount);
  }
}

function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useDid.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  if (demo !== useDid.getState().sample || restarted) useDid.setState({ ...empty, sample: demo });
  else endMonth();
}
useStore.persist.onFinishHydration(() => settle());
useDid.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
  else if (a.demoClock !== b.demoClock || a.ready !== b.ready) settle();
});
