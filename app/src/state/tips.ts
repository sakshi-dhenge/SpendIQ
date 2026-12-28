import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { sheetOut } from '../ai/outbound.ts';
import type { Answer, Sheet } from '../brain/forAI.ts';
import { coach } from '../services/coach.ts';
import { useAI } from './ai.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Data = {
  /** The last note exactly as it went, and what came back, still without a name or an amount in it. */
  last?: { note: string; at: string; answer: Answer };
};
type State = Data & {
  /** Sends a note, unless the same one has an answer already. It never fails loudly: without an answer the page has the phone's own words. */
  ask(sheet: Sheet): Promise<void>;
};
let asking: string | undefined;

export const useTipStore = create<State>()(
  persist(
    (set, get) => ({
      last: undefined,
      ask: async (sheet) => {
        const note = JSON.stringify(sheet);
        if (!useAI.getState().on || get().last?.note === note || asking === note) return;
        asking = note;
        const answer = await coach.advise(sheetOut(sheet)).catch(() => undefined);
        if (asking !== note) return;
        asking = undefined;
        // Set sentences are for the sample month. They must never look like advice about someone's own money.
        if (answer && useAI.getState().on && (!answer.sample || useStore.getState().demo)) set({ last: { note, at: now().toISOString(), answer } });
      },
    }),
    { name: 'spendiq-tips', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ last }) => ({ last }) },
  ),
);

const forget = () => { asking = undefined; useTipStore.setState({ last: undefined }); };
useAI.subscribe((a, b) => { if (b.on && !a.on) forget(); });
useStore.subscribe((a, b) => {
  if (useStore.persist.hasHydrated() && (sampleRestarted(a, b) || a.demo !== b.demo)) forget();
});
