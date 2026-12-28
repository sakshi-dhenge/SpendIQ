import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleRestarted, useStore } from './store.ts';

type Answer = { /** Sarvam may see their payments, as `ai/outbound.ts` makes them. */ on: boolean; /** They were asked, and said yes or not now. */ asked: boolean };
type Data = Answer & { /** Their own answer, while they look at the sample month. */ mine?: Answer };
type State = Data & { turnOn(): void; /** Also turns it off again. */ notNow(): void };

const NONE: Answer = { on: false, asked: false };

/** Before this there was a switch for tips alone. Whoever had it on starts with this on. */
const saved = {
  getItem: async (name: string) => {
    const own = await AsyncStorage.getItem(name);
    if (own) return own;
    const tips = await AsyncStorage.getItem('spendiq-tips');
    return tips && JSON.parse(tips)?.state?.on === true ? JSON.stringify({ state: { on: true, asked: true }, version: 0 }) : null;
  },
  setItem: (name: string, value: string) => AsyncStorage.setItem(name, value),
  removeItem: (name: string) => AsyncStorage.removeItem(name),
};

/** The one permission for AI. */
export const useAI = create<State>()(
  persist(
    (set) => ({
      ...NONE,
      turnOn: () => set({ on: true, asked: true }),
      notNow: () => set({ on: false, asked: true }),
    }),
    { name: 'spendiq-ai', storage: createJSONStorage(() => saved), partialize: ({ on, asked, mine }) => ({ on, asked, mine }) },
  ),
);

// A yes in the sample month isn't one for their own, and visiting it doesn't lose theirs.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  const { on, asked, mine } = useAI.getState();
  if (a.demo && !b.demo) useAI.setState({ ...NONE, mine: { on, asked } });
  else if (!a.demo && b.demo) useAI.setState({ ...(mine ?? NONE), mine: undefined });
  else if (sampleRestarted(a, b)) useAI.setState(NONE);
});
