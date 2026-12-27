import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayKey } from '../core/money.ts';
import { choiceKey, type Choice, type Choices, type Upcoming } from '../core/repeats.ts';
import { now, useStore } from './store.ts';

type State = {
  choices: Choices;
  /** Quiet about this charge until the next one. */
  keep(u: Upcoming): void;
  /** They left to cancel it, so ask once how it went. */
  leave(u: Upcoming): void;
  answer(u: Upcoming, cancelled: boolean): void;
  /** Takes back "cancelled". */
  remind(u: Upcoming): void;
};

export const useRepeatChoices = create<State>()(
  persist(
    (set) => {
      const save = (u: Upcoming, choice: Choice) => set((s) => ({ choices: { ...s.choices, [choiceKey(u, s.choices)]: choice } }));
      return {
        choices: {},
        keep: (u) => save(u, { kept: dayKey(u.on) }),
        leave: (u) => save(u, { went: dayKey(u.on) }),
        answer: (u, cancelled) => save(u, cancelled ? { cancelled: dayKey(now()) } : {}),
        remind: (u) => save(u, {}),
      };
    },
    { name: 'spendiq-repeats', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ choices }) => ({ choices }) },
  ),
);

// Starting the sample month again, or leaving it, also forgets what was decided there.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  const restarted = a.demo && a.forgotten !== b.forgotten && !a.forgotten.length;
  if (restarted || a.demo !== b.demo) useRepeatChoices.setState({ choices: {} });
});
