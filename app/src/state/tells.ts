import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleRestarted, useStore } from './store.ts';

/** "Tell me when food passes 3,000." One for each budget, every month, until they say stop. `nudges/plan.ts` sends it. */
export type TellMe = { id: string; categoryId: string; amount: number };
type Data = { tells: TellMe[]; sample: boolean };
type Actions = {
  /** Sets it, in place of an earlier one for this budget. Returns what puts back what was there. */
  tellMe(categoryId: string, amount: number): () => void;
  /** Returns what puts it back. */
  stop(categoryId: string): () => void;
};
const empty: Data = { tells: [], sample: false };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useTells = create<Data & Actions>()(
  persist(
    (set, get) => {
      const put = (categoryId: string, tell?: TellMe) => {
        const was = get().tells.find((t) => t.categoryId === categoryId);
        const swap = (x?: TellMe) => set((s) => ({ tells: [...s.tells.filter((t) => t.categoryId !== categoryId), ...(x ? [x] : [])] }));
        swap(tell);
        return () => swap(was);
      };
      return { ...empty, tellMe: (categoryId, amount) => put(categoryId, { id: newId(), categoryId, amount }), stop: (categoryId) => put(categoryId) };
    },
    { name: 'spendiq-tells', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ tells, sample }) => ({ tells, sample }) },
  ),
);

/** What they asked for in the sample month ends with it, and their own never shows up there. */
function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useTells.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  if (demo !== useTells.getState().sample || restarted) useTells.setState({ ...empty, sample: demo });
}
useStore.persist.onFinishHydration(() => settle());
useTells.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
});
