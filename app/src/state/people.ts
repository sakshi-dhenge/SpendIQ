import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { categoryState } from '../core/money.ts';
import { showMonth } from '../features/month.ts';
import { visitSample } from '../features/start/visit.ts';
import { useStoryWords } from '../features/story/words.ts';
import type { Tell } from '../core/about.ts';
import { yourMonth } from '../core/yours.ts';
import { READER } from '../core/messageImport.ts';
import { DEMO_NOW } from '../core/seed.ts';
import type { Who } from '../i18n/you.ts';
import { useAbout } from './about.ts';
import { useAI } from './ai.ts';
import { useCards } from './cards.ts';
import { useChats } from './chats.ts';
import { useDid } from './did.ts';
import { useFound } from './found.ts';
import { useJobs } from './jobs.ts';
import { settleOwed } from './owed.ts';
import { usePlaces } from './places.ts';
import { useQuestion } from './question.ts';
import { useRepeatChoices } from './repeats.ts';
import { KEPT } from './room.ts';
import { now, sampleRestarted, useStore } from './store.ts';
import { useTells } from './tells.ts';
import { useVisits } from './visits.ts';

/** The live demo only: whose month is open, and whether the first page has been seen. Nothing on a phone imports this file. */
type Person = {
  id: Who; met: boolean; /** Counts the changes, so that the pages start afresh with each. */ turn: number;
  /** The mark of the file, or of the sample, that this month began as. */
  of?: string;
  /** The mark of the month on its first day. Not set for one that was opened before there were marks. */
  first?: string;
  /** What is left for food in the months put aside that were changed, because what is said of a person is about their month before that. */
  left: Partial<Record<Who, Left>>;
  /** The visitor has answered the first questions, so there is a month of theirs to open. */
  yours?: boolean;
};
/** `name` is the budget's. Null in a month without that budget. */
export type Left = { amount: number; name: string } | null;
export const usePerson = create<Person>()(
  persist((): Person => ({ id: 'sample', met: false, turn: 0, left: {} }), {
    name: 'spendiq-person', storage: createJSONStorage(() => AsyncStorage), partialize: ({ id, met, of, first, left, yours }) => ({ id, met, of, first, left, yours }),
  }),
);

/** Nobody here while they use the demo with their own money, or answer its first questions. */
export const personNow = (): Who | undefined => { const { demo, ready } = useStore.getState(); return demo && ready ? usePerson.getState().id : undefined; };

/** What a person's file may hold, besides the main store. Never the visitor's own: their AI answer and which page they have seen. */
const OTHERS = [useAbout, useJobs, useRepeatChoices, useQuestion, useDid, useTells, useChats, usePlaces, useFound, useCards];
/** The main store first, because the others save themselves when it changes. */
const STORES = [useStore, ...OTHERS, useStoryWords];
const nameOf = (s: { persist: { getOptions(): { name?: string } } }) => s.persist.getOptions().name!;
type Bytes = Record<string, string>;

/** Short, and different for every text we have. */
function markOf(text: string): string {
  let [a, b] = [0xdeadbeef, 0x41c6ce57];
  for (let i = 0; i < text.length; i++) { const ch = text.charCodeAt(i); a = Math.imul(a ^ ch, 2654435761); b = Math.imul(b ^ ch, 1597334677); }
  return `${(a >>> 0).toString(36)}${(b >>> 0).toString(36)}`;
}
const SAMPLE = markOf(JSON.stringify(useStore.getInitialState()));

/** Everything a visitor can change in a month. Not what the app notes by itself, nor the language and the look, which are theirs in every month. */
function stands(): string {
  const { categories, goal, otherGoals, spends, skips, wishes, told, pastGoals, forgotten, nudges, pause, profile: { lang: _, look: __, ...profile } } = useStore.getState();
  const { book } = useAbout.getState();
  return markOf(JSON.stringify([
    categories, goal, wishes, pastGoals, forgotten, nudges, pause, profile, told.length,
    spends.map((x) => [x.at, x.amount, x.merchant, x.categoryId, x.goal, x.shared]), skips.map((x) => [x.id, x.amount, x.goal]),
    book.facts.filter((f) => f.from !== 'noticed').map((f) => [f.key, f.subject, f.from]), book.removed,
    useChats.getState().chats.length, useDid.getState().log.length, useDid.getState().quiet, useTells.getState().tells,
    useJobs.getState().watches.map((w) => [w.id, w.limit]), useRepeatChoices.getState().choices, useCards.getState().picked, ...(otherGoals.length ? [otherGoals] : []),
  ]));
}

/** What the food budget of the month that is open still has. */
export function foodLeft(): Left {
  const { categories, spends } = useStore.getState();
  const food = categories.find((k) => k.id === 'food');
  return food ? { amount: categoryState(food, spends, now()).left, name: food.name } : null;
}
const without = (left: Person['left'], id: Who) => { const { [id]: _, ...rest } = left; return rest; };

/** Whether they did anything in the month that is open. */
export function useChanged(): boolean {
  const { first, turn } = usePerson();
  const all = [useStore(), useAbout((s) => s.book), useChats((s) => s.chats), useDid(), useTells((s) => s.tells), useJobs((s) => s.watches), useRepeatChoices((s) => s.choices), useCards((s) => s.picked)];
  const now = useMemo(stands, [...all, turn]);
  return now !== first;
}

const whenRead = (s: (typeof STORES)[number] | typeof usePerson, then: () => void) => {
  if (s.persist.hasHydrated()) return then();
  const stop = s.persist.onFinishHydration(() => { stop(); then(); });
};
const allRead = Promise.all([usePerson, ...STORES].map((s) => new Promise<void>((done) => whenRead(s, done))));

// A link opens on somebody's month, never on the questions of a first run.
whenRead(useStore, () => {
  const { ready, finishSetup } = useStore.getState();
  if (ready) return;
  finishSetup(true);
  void allRead.then(() => usePerson.setState({ id: 'sample', of: SAMPLE, first: stands() }));
});

// Whoever comes in by a link to another page has seen the app, so its first page is not put before Home later.
whenRead(usePerson, () => { if ((globalThis.location?.pathname ?? '/') !== '/') usePerson.setState({ met: true }); });

// Whoever starts the sample month in another way gets the first person.
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated() || !sampleRestarted(a, b)) return;
  usePerson.setState({ id: 'sample', of: SAMPLE, first: undefined });
  // The other stores hear of it after this one.
  queueMicrotask(() => { if (usePerson.getState().id === 'sample' && !usePerson.getState().first) usePerson.setState({ first: stands() }); });
});

type Aside = { of: string; first?: string; stores: Bytes };

/** Keeps the month that is open for when they come back to it. Their own money waits in `features/start/visit.ts`. */
export async function putAside() {
  // What they have paid for is in it, though the bank's message is still on its way.
  settleOwed();
  const id = personNow();
  const { of, first } = usePerson.getState();
  if (!id || !of) return;
  const left = stands() !== first ? foodLeft() : undefined;
  usePerson.setState((s) => ({ left: left === undefined ? without(s.left, id) : { ...s.left, [id]: left } }));
  const stores: Bytes = {};
  for (const s of STORES) { const bytes = await AsyncStorage.getItem(nameOf(s)); if (bytes) stores[nameOf(s)] = bytes; }
  await AsyncStorage.setItem(KEPT + id, JSON.stringify({ of, first, stores } satisfies Aside));
}

/** What they left, while it still belongs to the month as it is made today. */
async function asideOf(id: Who, of: string): Promise<Aside | undefined> {
  try {
    const was = JSON.parse(await AsyncStorage.getItem(KEPT + id) ?? 'null') as Aside | null;
    return was?.of === of && was.stores?.[nameOf(useStore)] ? was : undefined;
  } catch { return undefined; }
}

/** Puts a month in the stores. False when a part of it can't be read. */
async function put(bytes: Bytes): Promise<boolean> {
  // Every store empties itself when the sample starts again. These few don't listen for it.
  useStore.getState().resetDemo();
  useStore.setState({ nudges: true, pause: false });
  useVisits.setState({ pretend: [] });
  useStoryWords.setState({ asked: {}, lines: {} });
  for (const s of STORES) {
    const saved = bytes[nameOf(s)];
    if (!saved) continue;
    // Read in the same moment as it is written. In between, a store that is still busy could save the last month over it.
    await Promise.all([AsyncStorage.setItem(nameOf(s), saved), s.persist.rehydrate()]);
    if (s.persist.hasHydrated()) continue;
    // A store that failed to read no longer saves, until it has read that there is nothing.
    await AsyncStorage.removeItem(nameOf(s));
    await s.persist.rehydrate();
    return false;
  }
  return true;
}

/** The visitor's month as it began, so that it can start again too. */
const YOURS = 'spendiq-yours';
/** Makes a month around what they answered, and opens it at Home. Their answers stay in this browser. */
export async function openYours(told: Tell[]): Promise<boolean> {
  const { profile, categories, goal, otherGoals, spends, skips, told: bank, book, verdicts } = yourMonth(told);
  const { lang, look } = useStore.getState().profile;
  const state = {
    demo: true, ready: true, demoClock: DEMO_NOW, profile: { ...profile, lang, look }, categories, goal, otherGoals, spends, skips, told: bank,
    pastGoals: [], wishes: [], forgotten: [], nudges: true, pause: false, nudgeLog: [], readMessages: false, messagesReadAt: 0, readBy: READER,
  };
  const file: Bytes = { [nameOf(useStore)]: JSON.stringify({ state, version: 1 }), [nameOf(useAbout)]: JSON.stringify({ state: { book, verdicts }, version: 1 }) };
  await AsyncStorage.setItem(YOURS, JSON.stringify(file));
  const opened = await openPerson('you', true);
  if (opened) usePerson.setState({ yours: true, met: true });
  return opened;
}

let asked = 0;
let last: Promise<unknown> = Promise.resolve();
/**
 * Opens the app as another invented person, at Home, with what the visitor did there before, or from its first day when `afresh`.
 * The language, the look and the answer about AI are the visitor's and stay. False when the month couldn't be fetched, and then nothing has changed.
 */
export function openPerson(id: Who, afresh = false): Promise<boolean> {
  const mine = ++asked;
  // One at a time, so that no month is put aside half open.
  const opened = last.then(() => open(id, afresh, mine));
  last = opened.catch(() => {});
  return opened;
}

async function open(id: Who, afresh: boolean, mine: number): Promise<boolean> {
  // A later tap wins.
  if (mine !== asked) return true;
  if (id === personNow() && !afresh) { home(); return true; }
  let file: Bytes = {};
  let of = SAMPLE;
  if (id !== 'sample') {
    try {
      const r = id === 'you' ? undefined : await fetch(`/people/${id}.json`);
      const text = r ? await r.text() : await AsyncStorage.getItem(YOURS) ?? '{}';
      file = JSON.parse(text) as Bytes;
      if (r && !r.ok || !file.spendiq) return false;
      of = markOf(text);
    } catch { return false; }
    if (mine !== asked) return true;
  }
  if (id !== personNow()) await putAside();
  // A visitor's own month is put aside, as the sample month does it.
  await visitSample();
  const { lang, look } = useStore.getState().profile;
  const { on, asked: answered } = useAI.getState();
  const was = afresh ? undefined : await asideOf(id, of);
  const back = !!was && await put({ ...file, ...was.stores });
  if (!back) await put(file);
  await AsyncStorage.removeItem(KEPT + id);
  useStore.getState().setProfile({ lang, look });
  useAI.setState({ on, asked: answered });
  usePerson.setState((s) => ({ id, of, first: back ? was.first : stands(), turn: s.turn + 1, left: without(s.left, id) }));
  home();
  return true;
}

function home() {
  showMonth(0);
  if (router.canDismiss()) router.dismissAll();
  router.replace('/');
}
