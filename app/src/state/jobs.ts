import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { itemKey, KEEP_PRICES, type Opened, type Price, type Watch } from '../core/jobs.ts';
import { sampleWatches } from '../core/jobsSample.ts';
import { dayKey } from '../core/money.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = {
  watches: Watch[];
  opened?: Opened;
  /** When a price was last looked up, by watch id, on the real clock in milliseconds. */
  checked: Record<string, number>;
  /** This is the invented list of the sample month. */
  sample: boolean;
};

type Jobs = Data & {
  /** Asking for the same thing again starts it afresh, so it may speak again. `looked` when its price is already being looked up. */
  watch(w: Pick<Watch, 'item' | 'limit' | 'from'> & { looked?: boolean }): void;
  stop(id: string): void;
  /** Puts back what Stop took away. */
  restore(w: Watch): void;
  priceSeen(id: string, price: Price): void;
  tried(id: string): void;
  /** Said today, so it won't be said tomorrow. */
  told(id: string): void;
  leftToBuy(what?: string): void;
};

const empty: Data = { watches: [], opened: undefined, checked: {}, sample: false };
const sampleData: Data = { ...empty, watches: sampleWatches, sample: true };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** What the shopping helper is doing by itself. It stays on this phone. */
export const useJobs = create<Jobs>()(
  persist(
    (set) => ({
      ...empty,
      watch: ({ item, limit, from, looked }) =>
        set((s) => {
          const old = s.watches.find((w) => itemKey(w.item) === itemKey(item));
          const fresh: Watch = { id: old?.id ?? newId(), item, limit, from, addedAt: old?.addedAt ?? now().toISOString(), seen: old?.seen ?? [] };
          return { watches: [...s.watches.filter((w) => w !== old), fresh], ...(looked && { checked: { ...s.checked, [fresh.id]: Date.now() } }) };
        }),
      stop: (id) => set((s) => ({ watches: s.watches.filter((w) => w.id !== id), ...(s.opened?.what === id && { opened: undefined }) })),
      restore: (w) => set((s) => ({ watches: s.watches.some((x) => x.id === w.id) ? s.watches : [...s.watches, w] })),
      priceSeen: (id, price) => set((s) => ({ watches: s.watches.map((w) => (w.id === id ? { ...w, seen: [...w.seen, price].filter((_, i, all) => !i || i > all.length - KEEP_PRICES) } : w)) })),
      tried: (id) => set((s) => ({ checked: { ...s.checked, [id]: Date.now() } })),
      told: (id) => set((s) => ({ watches: s.watches.map((w) => (w.id === id && !w.told ? { ...w, told: dayKey(now()) } : w)) })),
      leftToBuy: (what) => set({ opened: what ? { what, day: dayKey(now()) } : undefined }),
    }),
    {
      name: 'spendiq-jobs', version: 2, storage: createJSONStorage(() => AsyncStorage),
      // Version 1 also kept what was in each basket, to say what would run out. That is gone, and so is what it kept.
      migrate: (old) => { const { watches, opened, checked, sample } = old as Data; return { watches, opened: opened?.what === 'basket' ? undefined : opened, checked, sample }; },
      partialize: ({ watches, opened, checked, sample }) => ({ watches, opened, checked, sample }),
    },
  ),
);

/** The sample month brings its own history, and leaving it takes all of that away. */
function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useJobs.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  if (demo !== useJobs.getState().sample || (demo && restarted)) useJobs.setState(demo ? sampleData : empty);
}
useStore.persist.onFinishHydration(() => settle());
useJobs.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
});
