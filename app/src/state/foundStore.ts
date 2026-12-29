import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { claimKey } from '../brain/found/choice.ts';
import type { Choice } from '../brain/found/types.ts';
import { dayKey } from '../core/money.ts';
import { useAI } from './ai.ts';
import { now, sampleRestarted, useStore } from './store.ts';

export type Daily = {
  /** The day that has had its one call. */
  attempted?: string; choice?: Choice;
  /** Patterns about these are not brought up again. */
  muted: string[];
  /** Until when a fact stays away from the first place, and how often it was passed by. */
  rests: Record<string, { until: string; passed: number }>;
  /** The kinds of fact they opened, the latest last. */
  liked: string[];
};
type State = { mine: Daily; sample: Daily };
export const emptyDaily: Daily = { muted: [], rests: {}, liked: [] };
export const useFound = create<State>()(persist(() => ({ mine: emptyDaily, sample: emptyDaily }), {
  name: 'spendiq-found', version: 2, storage: createJSONStorage(() => AsyncStorage),
  // Before 29 December 2026 it held one pattern. What they had dismissed stays dismissed.
  migrate: (was) => {
    const old = was as { mine?: Partial<Daily>; sample?: Partial<Daily> } | undefined;
    return { mine: { ...emptyDaily, muted: old?.mine?.muted ?? [] }, sample: { ...emptyDaily, muted: old?.sample?.muted ?? [] } };
  },
}));

export const foundSlot = () => (useStore.getState().demo ? 'sample' : 'mine');
export const todayFound = () => (useAI.getState().on ? useFound.getState()[foundSlot()].choice : undefined);

/** What was read makes room for something else, for longer when nobody opened it and longer again the second time. */
const RESTS = { opened: 3, passed: 7, passedAgain: 30 };
const LIKED = 5;
const after = (day: string, days: number) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + days); return dayKey(d); };

/** Being on the screen counts once a day. An opening later that day always takes it back. */
export function reactToFound(id: string, response: 'seen' | 'useful' | 'mute') {
  const key = foundSlot();
  const d = useFound.getState()[key];
  const choice = todayFound();
  if (!choice?.id || id !== choice.id || choice.day !== dayKey(now())) return;
  const its = choice.claim ? claimKey(choice.claim) : choice.id;
  const passed = d.rests[its]?.passed ?? 0;
  const put = (days: number, more: number, patch: Partial<Daily>) => useFound.setState({ [key]: { ...d, rests: { ...d.rests, [its]: { until: after(choice.day, days), passed: more } }, ...patch } });
  if (response === 'mute') {
    if (choice.claim) useFound.setState({ [key]: { ...d, choice: { ...choice, id: '', claim: undefined }, muted: [...new Set([...d.muted, choice.claim.subject])] } });
    return;
  }
  if (choice.opened || (choice.seen && response === 'seen')) return;
  if (response === 'seen') return put(passed ? RESTS.passedAgain : RESTS.passed, passed + 1, { choice: { ...choice, seen: true } });
  put(RESTS.opened, 0, { choice: { ...choice, seen: true, opened: true }, ...(choice.kind && { liked: [...d.liked.filter((x) => x !== choice.kind), choice.kind].slice(-LIKED) }) });
}

useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (sampleRestarted(a, b) || a.demo !== b.demo) useFound.setState({ sample: emptyDaily });
  if (!a.demo && !a.ready && b.ready) useFound.setState({ mine: emptyDaily });
});
