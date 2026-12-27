import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useReducer } from 'react';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayKey, mergeSpends } from '../core/money.ts';
import { DEMO_NOW, seedCategories, seedGoal, seedProfile, seedSkips, seedSpends } from '../core/seed.ts';
import { asPaid, shareSpend } from '../core/share.ts';
import type { Category, Goal, Intent, Profile, Skip, Spend, Wish } from '../core/types.ts';
import type { NudgeLog } from '../nudges/plan.ts';

type Data = {
  /** Sample data runs on its own clock, so the demo month never empties out. */
  demo: boolean;
  ready: boolean;
  /** The day they started with their own money. Not set in the sample month. */
  joinedOn?: string;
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
  /** Whether the phone may speak up on its own. */
  nudges: boolean;
  /** What it has said and is about to say, so a new plan never repeats itself. */
  nudgeLog: NudgeLog[];
  /** Whether payments are read from bank messages. Android only, and only in the build that can ask for it. */
  readMessages: boolean;
  /** When messages were last read, in epoch milliseconds. The one thing kept about them. 0 means never. */
  messagesReadAt: number;
};

type Actions = {
  setProfile(p: Partial<Profile>): void;
  setGoal(g: Partial<Goal>): void;
  saveCategory(c: Category): void;
  /** Moves part of one monthly limit to another. The month's total stays the same. */
  moveLimit(from: string, to: string, amount: number): void;
  /** These three return the id of what they added. */
  skip(i: Intent): string;
  wait(i: Intent): string;
  buy(i: Intent): string;
  /** Undoes one choice by its id. Another card may have added something since. */
  takeBack(how: 'skip' | 'wait' | 'buy', id: string): void;
  dropWish(id: string): void;
  importSpends(s: Spend[]): { added: number; duplicates: number };
  recategorise(id: string, categoryId: string): void;
  /** Counts only their part of a payment. Without `people`, the whole of it counts again. */
  share(id: string, people?: number): void;
  forget(traitId: string): void;
  setNudges(on: boolean): void;
  setRef(id: string, ref: string): void;
  setReadMessages(on: boolean): void;
  setMessagesReadAt(at: number): void;
  finishSetup(demo: boolean): void;
  resetDemo(): void;
  /** Back to the first run, to use the app with their own money. */
  leaveDemo(): void;
  setDemoClock(iso: string): void;
};

const demoData = (lang = seedProfile.lang): Data => ({
  demo: true, ready: false, joinedOn: undefined, demoClock: DEMO_NOW, profile: { ...seedProfile, lang }, categories: seedCategories, goal: seedGoal, spends: seedSpends, skips: seedSkips, wishes: [], forgotten: [], nudges: true, nudgeLog: [], readMessages: false, messagesReadAt: 0,
});

/** The sample month was started again. Undoing a removal can also empty `forgotten`, so a second list is checked. */
export const sampleRestarted = (a: Data, b: Data) => a.demo && a.wishes !== b.wishes && a.forgotten !== b.forgotten && !a.forgotten.length;

/** The sample month has just ended, whether the person went back to the first run or straight to their own money. */
export const sampleLeft = (a: Data, b: Data) => b.demo && b.ready && !(a.demo && a.ready);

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
      skip: ({ item, amount, categoryId }) => {
        const added: Skip = { id: id(), at: now().toISOString(), item, amount, categoryId };
        set((s) => ({ skips: [...s.skips, added] }));
        return added.id;
      },
      wait: ({ item, amount, categoryId }) => {
        const t = now();
        const added: Wish = { id: id(), item, amount, categoryId, addedAt: t.toISOString(), readyAt: new Date(t.getTime() + 86_400_000).toISOString() };
        set((s) => ({ wishes: [...s.wishes, added] }));
        return added.id;
      },
      buy: ({ item, amount, categoryId, planned }) => {
        const added: Spend = { id: id(), at: now().toISOString(), merchant: item, amount, categoryId, source: 'moment', ...(planned && { planned }) };
        set((s) => ({ spends: [...s.spends, added] }));
        return added.id;
      },
      takeBack: (how, gone) =>
        set((s) => (how === 'skip' ? { skips: s.skips.filter((x) => x.id !== gone) } : how === 'wait' ? { wishes: s.wishes.filter((x) => x.id !== gone) } : { spends: s.spends.filter((x) => x.id !== gone) })),
      dropWish: (w) => set((s) => ({ wishes: s.wishes.filter((x) => x.id !== w) })),
      importSpends: (incoming) => {
        const { spends } = get();
        const r = mergeSpends(spends.map(asPaid), incoming);
        set({ spends: [...spends, ...r.added] });
        return { added: r.added.length, duplicates: r.duplicates.length };
      },
      recategorise: (sid, categoryId) =>
        set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? { ...x, categoryId, needsReview: false } : x)) })),
      share: (sid, people) => set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? shareSpend(x, people) : x)) })),
      forget: (t) => set((s) => ({ forgotten: [...s.forgotten, t] })),
      setNudges: (nudges) => set({ nudges }),
      setRef: (sid, ref) => set((s) => ({ spends: s.spends.map((x) => (x.id === sid ? { ...x, ref } : x)) })),
      setReadMessages: (readMessages) => set({ readMessages }),
      setMessagesReadAt: (messagesReadAt) => set({ messagesReadAt }),
      finishSetup: (demo) =>
        set((s) =>
          demo ? { ready: true, demo } : { ready: true, demo, joinedOn: dayKey(new Date()), spends: [], skips: [], wishes: [], goal: { ...s.goal, picture: undefined, startedOn: dayKey(new Date()) } },
        ),
      setDemoClock: (demoClock) => set({ demoClock }),
      resetDemo: () => set((s) => ({ ...demoData(s.profile.lang), ready: true, nudges: s.nudges })),
      leaveDemo: () => set((s) => demoData(s.profile.lang)),
    }),
    {
      name: 'spendiq', version: 1, storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);

const clockOf = (s: { demo: boolean; demoClock: string }): Date => (s.demo ? new Date(s.demoClock) : new Date());

export const now = (): Date => clockOf(useStore.getState());

/** Re-renders when the demo clock moves, and in real use every half hour and on returning to the app. */
export const useNow = (): Date => {
  useStore((s) => s.demoClock);
  const demo = useStore((s) => s.demo);
  const [, tick] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (demo) return;
    let timer: ReturnType<typeof setTimeout>;
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { tick(); arm(); }, 1_800_000 - (Date.now() % 1_800_000) + 500);
    };
    arm();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') { tick(); arm(); } });
    return () => { clearTimeout(timer); sub.remove(); };
  }, [demo]);
  return now();
};
