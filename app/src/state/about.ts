import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as about from '../core/about.ts';
import type { Book, Doing, Tell, Want } from '../core/about.ts';
import { goalForStore, noticedFrom, toldByScreens, type Verdict } from '../core/aboutNotice.ts';
import { now, useStore } from './store.ts';

type About = {
  book: Book;
  verdicts: Verdict[];
  tell(told: Tell[], from: 'said' | 'chose'): void;
  remove(id: string): void;
  /** Call when a question is shown, and `skipped` when they pass on it. */
  asked(id: string, doing: Doing): void;
  skipped(id: string): void;
  /** "Biryani, ₹500. Worth it?" */
  judge(subject: string, worth: boolean): void;
  /** Works out again what their payments and answers show. */
  refresh(): void;
};

/** What the app knows about the person. It is stored on this phone and has no route to the server. */
export const useAbout = create<About>()(
  persist(
    (set, get) => ({
      book: about.emptyBook,
      verdicts: [],
      tell: (told, from) => {
        set((s) => ({ book: about.tell(s.book, told, from, now()) }));
        // The budget screens still read these three from the main store.
        const main = useStore.getState();
        for (const t of told) {
          if (t.key === 'goal') main.setGoal(goalForStore(t.value, main.goal, main.ready ? now() : new Date()));
          if (t.key === 'pay') main.setProfile({ monthlyPay: t.value });
          if (t.key === 'bill' && t.subject === 'rent') main.setProfile({ rent: t.value.amount });
        }
      },
      remove: (id) => {
        set((s) => ({ book: about.remove(s.book, id) }));
        if (id === 'bill:rent') useStore.getState().setProfile({ rent: undefined });
        // The cards on Home check this list, so a removed habit has to be on both.
        if (id.startsWith('habit:')) useStore.getState().forget(id.slice('habit:'.length));
      },
      asked: (id, doing) => set((s) => ({ book: about.asked(s.book, id, doing, now()) })),
      skipped: (id) => set((s) => ({ book: about.skipped(s.book, id) })),
      judge: (subject, worth) => {
        set((s) => ({ verdicts: [...s.verdicts, { subject, worth, at: now().toISOString() }] }));
        get().refresh();
      },
      refresh: () => {
        const { spends, skips, categories, forgotten } = useStore.getState();
        const { book, verdicts } = get();
        const removed = [...new Set([...book.removed, ...forgotten.map((t) => `habit:${t}`)])];
        const { payday } = about.read(book, ['payday'], now()).have;
        set({ book: about.notice({ ...book, removed }, noticedFrom({ spends, skips, categories, verdicts, payday }, now()), now()) });
      },
    }),
    {
      name: 'spendiq-about', version: 1, storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ book, verdicts }) => ({ book, verdicts }),
      onRehydrateStorage: () => (s) => s?.refresh(),
    },
  ),
);

useStore.subscribe((s, was) => {
  if (s.spends !== was.spends || s.skips !== was.skips || s.categories !== was.categories || s.forgotten !== was.forgotten || s.demoClock !== was.demoClock) useAbout.getState().refresh();
  // The number and goal screens write to the main store, so carry their edits over as things the person chose. What was
  // there before setup finished is sample data, never something they told us.
  if (s.ready && !s.demo && was.ready && !was.demo && (s.goal !== was.goal || s.profile !== was.profile))
    useAbout.setState((a) => ({ book: about.tell(a.book, toldByScreens(s, was, a.book), 'chose', now()) }));
});

/** What a feature calls: the facts it needs, what is missing, and the one question worth asking now. */
export const need = <W extends Want>(wants: readonly W[], doing: Doing) => about.need(useAbout.getState().book, wants, doing, now());
