import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { askedAt, type HomeQuestion } from '../brain/question.ts';
import { emptyBook, type Book } from '../core/about.ts';
import { withoutSample, withSample } from '../core/aboutSample.ts';
import type { Verdict } from '../core/aboutNotice.ts';
import { dayKey } from '../core/money.ts';
import { useAbout } from './about.ts';
import { now, sampleRestarted, useStore } from './store.ts';

export type Answer = { people: number } | { worth: boolean } | 'later';
type State = {
  /** Today's question. It stays until it is answered or the day ends. */
  shown?: { q: HomeQuestion; day: string; closed?: true };
  /** Kept only while the app is open, so the answer can be taken back. */
  answer?: { is: Answer; before: { book: Book; verdicts: Verdict[] } };
  show(q: HomeQuestion): void;
  reply(a: Answer): void;
  undo(): void;
  done(): void;
};

export const useQuestion = create<State>()(
  persist(
    (set, get) => ({
      show: (q) => {
        set({ shown: { q, day: dayKey(now()) }, answer: undefined });
        useAbout.getState().asked(q.id, askedAt(q));
      },
      reply: (is) => {
        const { shown } = get();
        if (!shown) return;
        const about = useAbout.getState();
        const { q } = shown;
        set({ shown: { ...shown, closed: true }, answer: { is, before: { book: about.book, verdicts: about.verdicts } } });
        if (is === 'later') about.skipped(q.id);
        else if ('people' in is) {
          about.tell([{ key: 'splits', subject: q.subject, value: is.people }], 'chose');
          useStore.getState().share(q.spendId, is.people);
        } else {
          // "biryani" and "Biryani" are one thing.
          const known = about.verdicts.find((v) => v.subject.toLowerCase() === q.subject.toLowerCase());
          about.judge(known?.subject ?? q.subject, is.worth);
        }
      },
      undo: () => {
        const { shown, answer } = get();
        if (!shown || !answer) return;
        if (typeof answer.is === 'object' && 'people' in answer.is) useStore.getState().share(shown.q.spendId);
        useAbout.setState(answer.before);
        set({ shown: { q: shown.q, day: shown.day }, answer: undefined });
      },
      done: () => set({ answer: undefined }),
    }),
    { name: 'spendiq-question', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ shown }) => ({ shown }) },
  ),
);

const known = () => { const { book, verdicts } = useAbout.getState(); return { book, verdicts }; };
const put = (k: ReturnType<typeof known>) => { useAbout.setState(k); useAbout.getState().refresh(); };

/** The sample month comes with made-up answers, and they leave with it. */
function sample(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useAbout.persist.hasHydrated()) return;
  const { ready, demo, profile } = useStore.getState();
  if (ready && demo) put(withSample(restarted ? { book: emptyBook, verdicts: [] } : known(), profile.lang));
  else if (ready) put(withoutSample(known()));
}
useStore.persist.onFinishHydration(() => sample());
useAbout.persist.onFinishHydration(() => sample());
sample();
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  const restarted = sampleRestarted(a, b);
  if (restarted || a.demo !== b.demo) useQuestion.setState({ shown: undefined, answer: undefined });
  if (restarted || a.demo !== b.demo || a.ready !== b.ready || (a.demo && a.profile.lang !== b.profile.lang)) sample(restarted);
});
