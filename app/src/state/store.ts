import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { mergeSpends } from '../core/money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import type { Category, Goal, Intent, Profile, Skip, Spend, Wish } from '../core/types.ts';

type Data = {
  /** Sample data runs on its own clock, so the demo month never empties out. */
  demo: boolean;
  ready: boolean;
  /** Demo only: the moment being shown, so the day can be scrubbed. */
  demoClock: string;
  profile: Profile;
  categories: Category[];
  goal: Goal;
  spends: Spend[];
  skips: Skip[];
  wishes: Wish[];
  /** Traits the user said are wrong. They stay hidden. */
  forgotten: string[];
};

type Actions = {
  setProfile(p: Partial<Profile>): void;
  setGoal(g: Partial<Goal>): void;
  saveCategory(c: Category): void;
  /** Moves part of one monthly limit to another. The month's total stays the same. */
  moveLimit(from: string, to: string, amount: number): void;
  skip(i: Intent): void;
  wait(i: Intent): void;
  buy(i: Intent): void;
  dropWish(id: string): void;
  importSpends(s: Spend[]): { added: number; duplicates: number };
  recategorise(id: string, categoryId: string): void;
  forget(traitId: string): void;
  finishSetup(demo: boolean): void;
  resetDemo(): void;
  setDemoClock(iso: string): void;
};

const demoData = (): Data => ({
  demo: true, ready: false, demoClock: DEMO_NOW, profile: seedProfile, categories: seedCategories, goal: seedGoal, spends: seedSpends, skips: seedSkips, wishes: [], forgotten: [],
});

const id = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const useStore = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...demoData(),
      setProfile: (p) => set((s) => ({ profile: { ...s.profile, ...p } })),
      setGoal: (g) => set((s) => ({ goal: { ...s.goal, ...g } })),
      saveCategory: (c) =>
        set((s) => ({ categories: s.categories.some((x) => x.id === c.id) ? s.categories.map((x) => (x.id === c.id ? c : x)) : [...s.categories, c] })),
      moveLimit: (from, to, amount) =>
        set((s) => ({ categories: s.categories.map((x) => (x.id === from ? { ...x, limit: x.limit - amount } : x.id === to ? { ...x, limit: x.limit + amount } : x)) })),
      skip: ({ item, amount, categoryId }) =>
        set((s) => ({ skips: [...s.skips, { id: id(), at: now().toISOString(), item, amount, categoryId }] })),
      wait: ({ item, amount, categoryId }) =>
        set((s) => {
          const t = now();
          return { wishes: [...s.wishes, { id: id(), item, amount, categoryId, addedAt: t.toISOString(), readyAt: new Date(t.getTime() + 86_400_000).toISOString() }] };
        }),
      buy: ({ item, amount, categoryId }) =>
        set((s) => ({ spends: [...s.spends, { id: id(), at: now().toISOString(), merchant: item, amount, categoryId, source: 'moment' }] })),
      dropWish: (w) => set((s) => ({ wishes: s.wishes.filter((x) => x.id !== w) })),
      importSpends: (incoming) => {
        const r = mergeSpends(get().spends, incoming);
        set({ spends: r.ledger });
        return { added: r.added.length, duplicates: r.duplicates.length };
      },
      recategorise: (sid, categoryId) =>
        set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? { ...x, categoryId, needsReview: false } : x)) })),
      forget: (t) => set((s) => ({ forgotten: [...s.forgotten, t] })),
      finishSetup: (demo) =>
        set((s) =>
          demo ? { ready: true, demo } : { ready: true, demo, spends: [], skips: [], wishes: [], goal: { ...s.goal, startedOn: new Date().toISOString().slice(0, 10) } },
        ),
      setDemoClock: (demoClock) => set({ demoClock }),
      resetDemo: () => set({ ...demoData(), ready: true }),
    }),
    { name: 'spendiq', version: 1, storage: createJSONStorage(() => AsyncStorage) },
  ),
);

const clockOf = (s: { demo: boolean; demoClock: string }): Date => (s.demo ? new Date(s.demoClock) : new Date());

export const now = (): Date => clockOf(useStore.getState());

/** Re-renders when the demo clock moves. */
export const useNow = (): Date => {
  useStore((s) => s.demoClock);
  return now();
};
