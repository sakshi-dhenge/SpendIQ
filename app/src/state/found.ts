import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { noticeFor } from '../ai/outbound.ts';
import { readClaims, verified } from '../brain/found/prove.ts';
import { SHAPES, type Choice, type Claim, type Feedback } from '../brain/found/types.ts';
import { insightsOf } from '../brain/insights/index.ts';
import type { Ledger } from '../brain/now.ts';
import { dayKey } from '../core/money.ts';
import type { Coach } from '../services/types.ts';
import { useAI } from './ai.ts';
import { now, sampleRestarted, useStore } from './store.ts';

type Reaction = { useful?: boolean; ignored?: boolean; until?: string };
type Daily = {
  attempted?: string; stamp?: number; choice?: Choice; muted: string[];
  reactions: Partial<Record<Claim['shape'], Reaction>>;
};
type State = { mine: Daily; sample: Daily };
const empty: Daily = { muted: [], reactions: {} };
export const useFound = create<State>()(persist(() => ({ mine: empty, sample: empty }), {
  name: 'spendiq-found', version: 1, storage: createJSONStorage(() => AsyncStorage),
}));

const slot = () => useStore.getState().demo ? 'sample' : 'mine';
export const todayFound = () => useAI.getState().on ? useFound.getState()[slot()].choice : undefined;

function feedback(d: Daily, day: string): Feedback {
  const r = d.reactions;
  return {
    useful: SHAPES.filter(s => r[s]?.useful),
    ignored: SHAPES.filter(s => r[s]?.ignored),
    resting: SHAPES.filter(s => (r[s]?.until ?? '') > day),
  };
}

/** Only one impression per day. An opening later that day always cancels the impression, even the second one. */
export function reactToFound(id: string, response: 'seen' | 'useful' | 'mute') {
  const key = slot();
  const d = useFound.getState()[key];
  const choice = todayFound();
  if (!choice || id !== `found:${choice.day}` || choice.day !== dayKey(now())) return;
  const { shape, subject } = choice.claim;
  const put = (patch: Partial<Daily>) => useFound.setState({ [key]: { ...d, ...patch } });
  if (response === 'mute') {
    put({ choice: undefined, muted: [...new Set([...d.muted, subject])] });
    return;
  }
  if (choice.opened || (choice.seen && response === 'seen')) return;
  const opened = response === 'useful';
  const until = new Date(choice.day + 'T12:00:00');
  until.setDate(until.getDate() + 30);
  const reaction: Reaction = opened ? { useful: true } : d.reactions[shape]?.ignored ? { until: dayKey(until) } : { ignored: true };
  put({ choice: { ...choice, seen: true, opened }, reactions: { ...d.reactions, [shape]: reaction } });
}

/** A local change detector across launches. A day turning over or a budget edit isn't a new payment. */
function stampOf(spends: Ledger['spends']) {
  let stamp = 0;
  for (const s of spends) {
    if (s.source === 'plan') continue;
    const row = JSON.stringify([s.id, s.at, s.amount, s.merchant, s.categoryId, s.place, s.needsReview, s.possibleDuplicateOf]);
    for (let i = 0; i < row.length; i++) stamp = Math.imul(stamp, 31) + row.charCodeAt(i) | 0;
  }
  return stamp;
}

let pending: AbortController | undefined;
useAI.subscribe(a => { if (!a.on) pending?.abort(); });
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (a.demo !== b.demo || !a.ready || sampleRestarted(a, b)) pending?.abort();
  if (sampleRestarted(a, b) || a.demo !== b.demo) useFound.setState({ sample: empty });
  if (!a.demo && !a.ready && b.ready) useFound.setState({ mine: empty });
});

/** Reserve the day before awaiting the network. Never retry on a remount or let an old answer follow a switch of ledgers. */
export async function searchToday(world: () => Ledger, notice: Coach['notice']) {
  if (!notice || !useAI.getState().on || !useStore.getState().ready || !useFound.persist.hasHydrated() ||
    !useStore.persist.hasHydrated() || !useAI.persist.hasHydrated()) return;
  const key = slot();
  const d = useFound.getState()[key];
  const at = now(), day = dayKey(at);
  if (d.attempted === day) return;
  const l = world();
  const stamp = stampOf(l.spends);
  if (stamp === d.stamp) return;
  const preferences = feedback(d, day);
  const request = noticeFor(l, at, insightsOf(l, at), preferences, d.muted);
  if (!request) return;
  const attempted = { ...d, attempted: day, stamp, choice: undefined };
  useFound.setState({ [key]: attempted });
  pending?.abort();
  const call = pending = new AbortController();
  try {
    const reply = await notice(request, call.signal);
    if (call.signal.aborted || key !== slot() || dayKey(now()) !== day || !useAI.getState().on) return;
    const latest = world(), time = now();
    const [best] = verified(latest, time, insightsOf(latest, time), readClaims(reply, request), preferences, d.muted);
    if (best) useFound.setState({ [key]: { ...attempted, choice: { day, claim: best.claim, about: best.insight.about } } });
  } catch {
    // Silence is the fallback, and the ordinary insights still appear. A dropped line doesn't use up the day.
    if (!call.signal.aborted) useFound.setState({ [key]: d });
  } finally {
    if (pending === call) pending = undefined;
  }
}
