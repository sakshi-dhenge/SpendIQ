import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleRestarted, useStore } from './store.ts';

type State = {
  /** The look each month or week got, by the recap's id. */
  looks: Record<string, string>;
  /** The look of this recap: the one it already has, or one drawn by chance from `among` and kept. */
  draw(id: string, among: string[]): string;
};

export const useRecapLooks = create<State>()(
  persist(
    (set, get) => ({
      looks: {},
      draw: (id, among) => {
        const had = get().looks[id];
        // A look can be gone after an update.
        if (had && among.includes(had)) return had;
        const look = among[Math.floor(Math.random() * among.length)];
        set((s) => ({ looks: { ...s.looks, [id]: look } }));
        return look;
      },
    }),
    { name: 'spendiq-recap', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ looks }) => ({ looks }) },
  ),
);

// The sample month and their own can have the same id.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (sampleRestarted(a, b) || a.demo !== b.demo) useRecapLooks.setState({ looks: {} });
});
