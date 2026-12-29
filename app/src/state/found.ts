import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { dayOut } from '../ai/outbound.ts';
import { claimKey, factsOf, goalLines, hellosOf, questionsOf, readDay } from '../brain/found/day.ts';
import type { Choice } from '../brain/found/types.ts';
import type { Ledger } from '../brain/now.ts';
import { dayKey } from '../core/money.ts';
import { bannersOf } from '../moment/nudge.ts';
import type { Coach } from '../services/types.ts';
import { useAI } from './ai.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Daily = {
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
const empty: Daily = { muted: [], rests: {}, liked: [] };
export const useFound = create<State>()(persist(() => ({ mine: empty, sample: empty }), {
  name: 'spendiq-found', version: 2, storage: createJSONStorage(() => AsyncStorage),
  // Before 29 December 2026 it held one pattern. What they had dismissed stays dismissed.
  migrate: (was) => {
    const old = was as { mine?: Partial<Daily>; sample?: Partial<Daily> } | undefined;
    return { mine: { ...empty, muted: old?.mine?.muted ?? [] }, sample: { ...empty, muted: old?.sample?.muted ?? [] } };
  },
}));

const slot = () => useStore.getState().demo ? 'sample' : 'mine';
export const todayFound = () => useAI.getState().on ? useFound.getState()[slot()].choice : undefined;

/** What was read makes room for something else, for longer when nobody opened it and longer again the second time. */
const RESTS = { opened: 3, passed: 7, passedAgain: 30 };
const LIKED = 5;
const FEW = 3;
const after = (day: string, days: number) => { const d = new Date(`${day}T12:00:00`); d.setDate(d.getDate() + days); return dayKey(d); };

/** Being on the screen counts once a day. An opening later that day always takes it back. */
export function reactToFound(id: string, response: 'seen' | 'useful' | 'mute') {
  const key = slot();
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

let pending: AbortController | undefined;
useAI.subscribe(a => { if (!a.on) pending?.abort(); });
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (a.demo !== b.demo || !a.ready || sampleRestarted(a, b)) pending?.abort();
  if (sampleRestarted(a, b) || a.demo !== b.demo) useFound.setState({ sample: empty });
  if (!a.demo && !a.ready && b.ready) useFound.setState({ mine: empty });
});

/** What the phone has to choose from today: what goes, and what each part of the answer will be held against. */
export function offerFor(l: Ledger, at: Date, d: Pick<Daily, 'muted' | 'rests' | 'liked'>) {
  const day = dayKey(at);
  const facts = factsOf(l, at, d.muted).filter((f) => !((d.rests[f.id]?.until ?? '') > day));
  const banners = bannersOf(l, at);
  // Where the month stands is there every day, so his first line comes from it only when little else is new.
  const out = dayOut({ facts, hello: facts.length < FEW ? hellosOf(l, at) : [], asks: questionsOf(l, at), banners, liked: d.liked, goal: goalLines(l, at) }, l.spends);
  return out && { request: out.request, sent: { real: out.real, facts, banners: banners.map(({ budget, lines }) => ({ budget, ids: lines.map((x) => `${budget}:${x.id}`) })) } };
}
/** The same for the page that shows what AI sees. */
export const todaysOffer = (l: Ledger, at: Date) => offerFor(l, at, useFound.getState()[slot()])?.request;

/** The one call of the day. The day is taken before it, so no remount asks twice and no late answer lands in another person's month. */
export async function prepareToday(world: () => Ledger, notice: Coach['notice']) {
  if (!notice || !useAI.getState().on || !useStore.getState().ready || !useFound.persist.hasHydrated() ||
    !useStore.persist.hasHydrated() || !useAI.persist.hasHydrated()) return;
  const key = slot();
  const d = useFound.getState()[key];
  const at = now(), day = dayKey(at);
  if (d.attempted === day) return;
  const offer = offerFor(world(), at, d);
  if (!offer) return;
  useFound.setState({ [key]: { ...d, attempted: day, choice: undefined } });
  pending?.abort();
  const call = pending = new AbortController();
  try {
    const reply = await notice(offer.request, call.signal);
    if (call.signal.aborted || key !== slot() || dayKey(now()) !== day || !useAI.getState().on) return;
    const choice = readDay(reply, offer.sent, world(), now());
    if (choice) useFound.setState((s) => ({ [key]: { ...s[key], choice } }));
  } catch {
    // Silence is the fallback, and the phone's own choice stands. A dropped line doesn't use up the day.
    if (!call.signal.aborted) useFound.setState({ [key]: d });
  } finally {
    if (pending === call) pending = undefined;
  }
}
