import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { itemKey, KEEP_BASKETS, KEEP_PRICES, type Basket, type Bought, type Opened, type Price, type Watch } from '../core/jobs.ts';
import { sampleBasket, sampleBought, sampleWatches } from '../core/jobsSample.ts';
import { dayKey } from '../core/money.ts';
import type { ShopItem } from '../core/shopping.ts';
import { now, useStore } from './store.ts';

type Data = {
  watches: Watch[];
  /** What was in each basket, newest last. */
  bought: Bought[];
  /** The last price found for what is running out. */
  basket?: Basket;
  /** Things they told us to stop following. */
  stopped: string[];
  /** The day they said "not yet" about running out. */
  notYet?: string;
  opened?: Opened;
  /** When a price was last looked up, by watch id or "basket", on the real clock in milliseconds. */
  checked: Record<string, number>;
  /** This is the invented history of the sample month. */
  sample: boolean;
};

type Jobs = Data & {
  /** Asking for the same thing again starts it afresh, so it may speak again. `looked` when its price is already being looked up. */
  watch(w: Pick<Watch, 'item' | 'limit' | 'from'> & { looked?: boolean }): void;
  stop(id: string): void;
  noteBasket(shop: string, items: ShopItem[]): void;
  /** Puts back what Stop took away. */
  restore(w: Watch): void;
  follow(query: string, on: boolean): void;
  priceSeen(id: string, price: Price): void;
  basketSeen(basket: Basket): void;
  tried(id: string): void;
  /** Said today, so it won't be said tomorrow. */
  told(id: string): void;
  waitWithBasket(): void;
  leftToBuy(what?: string): void;
};

const empty: Data = { watches: [], bought: [], basket: undefined, stopped: [], notYet: undefined, opened: undefined, checked: {}, sample: false };
const sampleData: Data = { ...empty, watches: sampleWatches, bought: sampleBought, basket: sampleBasket, sample: true };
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
      noteBasket: (shop, items) =>
        set((s) => (items.length ? { bought: [...s.bought, { at: now().toISOString(), shop, items }].slice(-KEEP_BASKETS), notYet: undefined, ...(s.opened?.what === 'basket' && { opened: undefined }) } : {})),
      restore: (w) => set((s) => ({ watches: s.watches.some((x) => x.id === w.id) ? s.watches : [...s.watches, w] })),
      follow: (query, on) => set((s) => ({ stopped: on ? s.stopped.filter((q) => q !== query) : [...new Set([...s.stopped, query])] })),
      priceSeen: (id, price) => set((s) => ({ watches: s.watches.map((w) => (w.id === id ? { ...w, seen: [...w.seen, price].filter((_, i, all) => !i || i > all.length - KEEP_PRICES) } : w)) })),
      basketSeen: (basket) => set({ basket }),
      tried: (id) => set((s) => ({ checked: { ...s.checked, [id]: Date.now() } })),
      told: (id) => set((s) => ({ watches: s.watches.map((w) => (w.id === id && !w.told ? { ...w, told: dayKey(now()) } : w)) })),
      waitWithBasket: () => set({ notYet: dayKey(now()), opened: undefined }),
      leftToBuy: (what) => set({ opened: what ? { what, day: dayKey(now()) } : undefined }),
    }),
    {
      name: 'spendiq-jobs', version: 1, storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ watches, bought, basket, stopped, notYet, opened, checked, sample }) => ({ watches, bought, basket, stopped, notYet, opened, checked, sample }),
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
  else if (a.demo && a.forgotten !== b.forgotten && !a.forgotten.length) settle(true);
});
