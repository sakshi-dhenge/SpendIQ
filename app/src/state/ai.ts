import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sampleRestarted, useStore } from './store.ts';

type Answer = { /** Sarvam may see their payments, as `ai/outbound.ts` makes them. */ on: boolean; /** They were asked, and said yes or not now. */ asked: boolean };
type Data = Answer & { /** Their own answer, while they look at the sample month. */ mine?: Answer };
type State = Data & { turnOn(): void; /** Also turns it off again. */ notNow(): void };

const NONE: Answer = { on: false, asked: false };

/** The one permission for AI. */
export const useAI = create<State>()(
  persist(
    (set) => ({
      ...NONE,
      turnOn: () => set({ on: true, asked: true }),
      notNow: () => set({ on: false, asked: true }),
    }),
    { name: 'spendiq-ai', storage: createJSONStorage(() => AsyncStorage), partialize: ({ on, asked, mine }) => ({ on, asked, mine }) },
  ),
);

/** The web app is open to everybody and our server pays for what they ask, so there even an invented month waits for a yes. */
const PUBLIC = typeof document !== 'undefined';
export const waitsForYes = () => PUBLIC && !useAI.getState().on;

// A yes in the sample month isn't one for their own, and visiting it doesn't lose theirs.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  const { on, asked, mine } = useAI.getState();
  if (a.demo && !b.demo) useAI.setState({ ...NONE, mine: { on, asked } });
  else if (!a.demo && b.demo) useAI.setState({ ...(mine ?? NONE), mine: undefined });
  else if (sampleRestarted(a, b)) useAI.setState(NONE);
});
