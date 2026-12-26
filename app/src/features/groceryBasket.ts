import { create } from 'zustand';
import { STARTER, type Line } from '../core/groceries.ts';

/** Kept while the app is open, so leaving the screen and coming back doesn't lose the basket. */
export const useBasket = create<{ lines: readonly Line[]; set(lines: readonly Line[]): void }>((set) => ({
  lines: STARTER,
  set: (lines) => set({ lines }),
}));
