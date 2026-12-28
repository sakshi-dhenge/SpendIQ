import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Answer, Sheet } from '../brain/forAI.ts';
import { coach } from '../services/coach.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = {
  /** Off until they turn it on. Nothing is written for AI before that. */
  on: boolean;
  /** The last note exactly as it went, and what came back, still without a name or an amount in it. */
  last?: { note: string; at: string; answer: Answer };
};
type State = Data & {
  turn(on: boolean): void;
  /** Sends a note, unless the same one has an answer already. It never fails loudly: without an answer the page has the phone's own words. */
  ask(sheet: Sheet): Promise<void>;
};
const empty: Data = { on: false, last: undefined };
let asking: string | undefined;

export const useTipStore = create<State>()(
  persist(
    (set, get) => ({
      ...empty,
      turn: (on) => set({ on, last: undefined }),
      ask: async (sheet) => {
        const note = JSON.stringify(sheet);
        if (!get().on || get().last?.note === note || asking === note) return;
        asking = note;
        const answer = await coach.advise(sheet).catch(() => undefined);
        if (asking !== note) return;
        asking = undefined;
        // Set sentences are for the sample month. They must never look like advice about someone's own money.
        if (answer && get().on && (!answer.sample || useStore.getState().demo)) set({ last: { note, at: now().toISOString(), answer } });
      },
    }),
    { name: 'spendiq-tips', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ on, last }) => ({ on, last }) },
  ),
);

// Trying it in the sample month isn't a yes for their own.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (sampleRestarted(a, b) || a.demo !== b.demo) { asking = undefined; useTipStore.setState(empty); }
});
