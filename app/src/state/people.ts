import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { showMonth } from '../features/month.ts';
import { visitSample } from '../features/start/visit.ts';
import { useStoryWords } from '../features/story/words.ts';
import type { PersonId } from '../i18n/people.ts';
import { useAbout } from './about.ts';
import { useAI } from './ai.ts';
import { useCards } from './cards.ts';
import { useChats } from './chats.ts';
import { useDid } from './did.ts';
import { useFound } from './found.ts';
import { useJobs } from './jobs.ts';
import { usePlaces } from './places.ts';
import { useQuestion } from './question.ts';
import { useRecapLooks } from './recap.ts';
import { useRepeatChoices } from './repeats.ts';
import { sampleRestarted, useStore } from './store.ts';
import { useTells } from './tells.ts';
import { useVisits } from './visits.ts';

/** The live demo only: whose month is open, and whether the first page has been seen. Nothing on a phone imports this file. */
type Person = { id: PersonId; met: boolean; /** Counts the changes, so that the pages start afresh with each. */ turn: number };
export const usePerson = create<Person>()(
  persist((): Person => ({ id: 'sample', met: false, turn: 0 }), {
    name: 'spendiq-person', storage: createJSONStorage(() => AsyncStorage), partialize: ({ id, met }) => ({ id, met }),
  }),
);

/** Nobody here while they use the demo with their own money. */
export const personNow = (): PersonId | undefined => (useStore.getState().demo ? usePerson.getState().id : undefined);

// A link opens on somebody's month, never on the questions of a first run.
const start = () => { const { ready, finishSetup } = useStore.getState(); if (!ready) finishSetup(true); };
if (useStore.persist.hasHydrated()) start();
else { const stop = useStore.persist.onFinishHydration(() => { stop(); start(); }); }

// Whoever starts the sample month in another way gets the first person.
useStore.subscribe((a, b) => { if (useStore.persist.hasHydrated() && sampleRestarted(a, b)) usePerson.setState({ id: 'sample' }); });

/** What a person's file may hold, besides the main store. Never the visitor's own: their AI answer and which page they have seen. */
const OTHERS = [useAbout, useJobs, useRepeatChoices, useQuestion, useDid, useTells, useChats, usePlaces, useFound, useRecapLooks, useCards];
const nameOf = (s: { persist: { getOptions(): { name?: string } } }) => s.persist.getOptions().name!;

let asked = 0;
/**
 * Opens the app as another invented person, at Home. The language, the look and the answer about AI are the visitor's and stay.
 * Everything else of the last person goes. False when their month couldn't be fetched, and then nothing has changed.
 */
export async function openPerson(id: PersonId): Promise<boolean> {
  const mine = ++asked;
  let file: Record<string, string> = {};
  if (id !== 'sample') {
    try {
      const r = await fetch(`/people/${id}.json`);
      file = await r.json() as typeof file;
      if (!r.ok || !file.spendiq) return false;
    } catch { return false; }
    // A later tap wins.
    if (mine !== asked) return true;
  }
  // A visitor's own month is put aside, as the sample month does it.
  await visitSample();
  const { lang, look } = useStore.getState().profile;
  const { on, asked: answered } = useAI.getState();
  // Every store empties itself when the sample starts again. These few don't listen for it.
  useStore.getState().resetDemo();
  useStore.setState({ nudges: true, pause: false });
  useVisits.setState({ pretend: [] });
  useStoryWords.setState({ asked: {}, lines: {} });
  if (id !== 'sample') {
    await AsyncStorage.setItem(nameOf(useStore), file.spendiq);
    await useStore.persist.rehydrate();
    // After the main store, because the others save themselves when it changes.
    for (const s of OTHERS) {
      const bytes = file[nameOf(s)];
      if (!bytes) continue;
      await AsyncStorage.setItem(nameOf(s), bytes);
      await s.persist.rehydrate();
    }
  }
  useStore.getState().setProfile({ lang, look });
  useAI.setState({ on, asked: answered });
  showMonth(0);
  usePerson.setState((s) => ({ id, turn: s.turn + 1 }));
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
  return true;
}
