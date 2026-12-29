import { dayOut } from '../ai/outbound.ts';
import { factsOf, goalLines, hellosOf, questionsOf, readDay } from '../brain/found/day.ts';
import type { Ledger } from '../brain/now.ts';
import { dayKey } from '../core/money.ts';
import { bannersOf } from '../moment/nudge.ts';
import type { Coach } from '../services/types.ts';
import { useAI } from './ai.ts';
import { emptyDaily as empty, foundSlot as slot, reactToFound, todayFound, useFound, type Daily } from './foundStore.ts';
import { now, sampleRestarted, useStore } from './store.ts';

export { reactToFound, todayFound, useFound };

const FEW = 3;

let pending: AbortController | undefined;
useAI.subscribe(a => { if (!a.on) pending?.abort(); });
useStore.subscribe((a, b) => {
  if (!useStore.persist.hasHydrated()) return;
  if (a.demo !== b.demo || !a.ready || sampleRestarted(a, b)) pending?.abort();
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
