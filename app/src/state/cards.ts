import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleRestarted, useStore } from './store.ts';

type State = {
  /** Which card each account is, by its id in `core/cards.ts`. */
  picked: Record<string, string>;
  pick(account: string, card: string): void;
};

/** What the person told us about which card is which. What a bank's own message says is with the other things it told. */
export const useCards = create<State>()(
  persist(
    (set) => ({ picked: {}, pick: (account, card) => set((s) => ({ picked: { ...s.picked, [account]: card } })) }),
    { name: 'spendiq-cards', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ picked }) => ({ picked }) },
  ),
);

useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (sampleRestarted(a, b) || a.demo !== b.demo) useCards.setState({ picked: {} });
});
