import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as about from '../core/about.ts';
import type { Book, Doing, Tell, Want } from '../core/about.ts';
import { goalForStore, noticedFrom, toldByScreens, type Verdict } from '../core/aboutNotice.ts';
import { withoutSample, withSample } from '../core/aboutSample.ts';
import { dayKey, goalId, hasGoal, MOST_GOALS, NO_GOAL } from '../core/money.ts';
import { now, sampleLeft, sampleRestarted, useStore } from './store.ts';

type About = {
  book: Book;
  verdicts: Verdict[];
  tell(told: Tell[], from: 'said' | 'chose'): void;
  /** Also clears the copy other screens read. Returns what puts both back. */
  remove(id: string): () => void;
  /** Call when a question is shown, and `skipped` when they pass on it. */
  asked(id: string, doing: Doing): void;
  skipped(id: string): void;
  /** "Biryani, ₹500. Worth it?" */
  judge(subject: string, worth: boolean): void;
  /** Works out again what their payments and answers show. */
  refresh(): void;
};

const sameBook = (a: Book, b: Book) => {
  if (a.facts.length !== b.facts.length || a.removed.length !== b.removed.length || a.asked.length !== b.asked.length) return false;
  if (JSON.stringify(a.removed) !== JSON.stringify(b.removed) || JSON.stringify(a.asked) !== JSON.stringify(b.asked)) return false;
  return a.facts.every((x, i) => {
    const y = b.facts[i];
    const sameUntil = x.until === y.until || (!!x.until && !!y.until && dayKey(new Date(x.until)) === dayKey(new Date(y.until)));
    return sameUntil && x.key === y.key && x.subject === y.subject && x.from === y.from && x.at === y.at &&
      x.events === y.events && x.outOf === y.outOf && x.sure === y.sure && x.corrected === y.corrected &&
      JSON.stringify(x.value) === JSON.stringify(y.value);
  });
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
          if (t.key === 'goal') {
            // Another name is another goal. The one they had stays, and one they have already is only picked.
            const { name } = t.value;
            const known = main.otherGoals.find((g) => g.name.toLowerCase() === name.toLowerCase());
            if (known) main.pickGoal(goalId(known));
            else if (main.ready && hasGoal(main.goal) && name.toLowerCase() !== main.goal.name.toLowerCase() && main.otherGoals.length < MOST_GOALS - 1) main.startGoal();
            main.setGoal(goalForStore(t.value, useStore.getState().goal, main.ready ? now() : new Date()));
          }
          if (t.key === 'pay') main.setProfile({ monthlyPay: t.value });
          if (t.key === 'bill' && t.subject === 'rent') main.setProfile({ rent: t.value.amount });
        }
      },
      remove: (id) => {
        const { book } = get();
        const main = useStore.getState();
        const { goal, otherGoals, profile: { monthlyPay, rent }, forgotten } = main;
        set({ book: about.remove(book, id) });
        if (id === 'goal') { if (otherGoals.length) main.finishGoal(); else main.setGoal(NO_GOAL); }
        if (id === 'pay') main.setProfile({ monthlyPay: 0 });
        if (id === 'bill:rent') main.setProfile({ rent: undefined });
        // The cards on Home check this list, so a removed habit has to be on both.
        if (id.startsWith('habit:')) main.forget(id.slice('habit:'.length));
        // Some habits are counted from payday.
        get().refresh();
        return () => {
          // The book listens to the main store, so it goes back last.
          useStore.setState((s) => ({ goal, otherGoals, forgotten, profile: { ...s.profile, monthlyPay, rent } }));
          set({ book });
        };
      },
      asked: (id, doing) => set((s) => ({ book: about.asked(s.book, id, doing, now()) })),
      skipped: (id) => set((s) => ({ book: about.skipped(s.book, id) })),
      judge: (subject, worth) => {
        set((s) => ({ verdicts: [...s.verdicts, { subject, worth, at: now().toISOString() }] }));
        get().refresh();
      },
      refresh: () => {
        const { ready, spends, skips, categories, forgotten } = useStore.getState();
        // Before the first run ends there are only the sample payments.
        if (!ready) return;
        const { book, verdicts } = get();
        const removed = [...new Set([...book.removed, ...forgotten.map((t) => `habit:${t}`)])];
        const { payday } = about.read(book, ['payday'], now()).have;
        const next = about.notice({ ...book, removed }, noticedFrom({ spends, skips, categories, verdicts, payday }, now()), now());
        if (!sameBook(book, next)) set({ book: next });
      },
    }),
    {
      name: 'spendiq-about', version: 1, storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ book, verdicts }) => ({ book, verdicts }),
    },
  ),
);

/** The sample month comes with made-up answers. Everything said or asked in it goes when it ends. */
function settle(left = false) {
  if (!useStore.persist.hasHydrated() || !useAbout.persist.hasHydrated()) return;
  const { ready, demo, profile } = useStore.getState();
  const prev = useAbout.getState();
  const base = left ? { book: about.emptyBook, verdicts: [] } : { book: prev.book, verdicts: prev.verdicts };
  // The first run is kept only once it is finished, so until then there is nothing about this person.
  const next = !ready ? { book: about.emptyBook, verdicts: [] } : demo ? withSample(base, profile.lang) : withoutSample(base);
  if (!sameBook(prev.book, next.book) || JSON.stringify(next.verdicts) !== JSON.stringify(prev.verdicts)) {
    useAbout.setState(next);
  }
  useAbout.getState().refresh();
}
useStore.persist.onFinishHydration(() => settle());
useAbout.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((s, was) => {
  const left = sampleLeft(s, was) || sampleRestarted(s, was);
  if (left || s.demo !== was.demo || s.ready !== was.ready || (s.demo && s.profile.lang !== was.profile.lang)) {
    settle(left);
    return;
  }
  if (s.spends !== was.spends || s.skips !== was.skips || s.categories !== was.categories || s.forgotten !== was.forgotten || s.demoClock !== was.demoClock) {
    useAbout.getState().refresh();
  }
  // The number and goal screens write to the main store, so carry their edits over as things the person chose. What was
  // there before setup finished is sample data, never something they told us.
  if (s.ready && !s.demo && was.ready && !was.demo && (s.goal !== was.goal || s.profile !== was.profile)) {
    const told = toldByScreens(s, was, useAbout.getState().book);
    if (told.length) useAbout.setState((a) => ({ book: about.tell(a.book, told, 'chose', now()) }));
  }
});

/** What a feature calls: the facts it needs, what is missing, and the one question worth asking now. */
export const need = <W extends Want>(wants: readonly W[], doing: Doing) => about.need(useAbout.getState().book, wants, doing, now());
