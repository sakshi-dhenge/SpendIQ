import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayKey } from '../core/money.ts';
import type { Did, Step } from '../core/plan.ts';
import { useJobs } from './jobs.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = { log: Did[]; /** What they asked us to stop bringing up: a budget's id, or "goal". */ quiet: string[]; sample: boolean };
type Actions = {
  /** Makes every change of a plan at once. */
  doIt(about: string, steps: Step[]): string;
  undo(id: string): void;
  hush(about: string, on?: boolean): void;
};

const KEEP = 200;
const empty: Data = { log: [], quiet: [], sample: false };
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
          else if (s.do === 'hold') useJobs.getState().watch({ item: s.watch.item, limit: s.watch.limit, from: s.watch.from });
        }
        if (did.spendId) main.takeBack('buy', did.spendId);
        set((x) => ({ log: x.log.map((d) => (d.id === id ? { ...d, undone: true } : d)) }));
      },
      hush: (about, on = true) => set((x) => ({ quiet: on ? [...new Set([...x.quiet, about])] : x.quiet.filter((q) => q !== about) })),
    }),
    { name: 'spendiq-did', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ log, quiet, sample }) => ({ log, quiet, sample }) },
  ),
);

/** Money lent between budgets was for one month. In the next, each has its usual size again. */
function endMonth() {
  const month = dayKey(now()).slice(0, 7);
  const over = useDid.getState().log.filter((d) => !d.undone && !d.settled && dayKey(new Date(d.at)).slice(0, 7) < month && d.steps.some((s) => s.do === 'move'));
  if (!over.length) return;
  const ids = new Set(over.map((d) => d.id));
  useDid.setState((x) => ({ log: x.log.map((d) => (ids.has(d.id) ? { ...d, settled: true } : d)) }));
  for (const d of over) for (const s of d.steps) if (s.do === 'move') useStore.getState().moveLimit(s.to, s.from, s.amount);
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
