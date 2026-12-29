import AsyncStorage from '@react-native-async-storage/async-storage';
import { AppState } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Ledger } from '../brain/now.ts';
import * as about from '../core/about.ts';
import { withLimit } from '../core/budgets.ts';
import { dayKey, goalId, hasGoal } from '../core/money.ts';
import { seedVisits } from '../core/seed.ts';
import type { Did, Step } from '../core/plan.ts';
import { useAbout } from './about.ts';
import { useCards } from './cards.ts';
import { reactToFound, todayFound } from './foundStore.ts';
import { useJobs } from './jobs.ts';
import { useRepeatChoices } from './repeats.ts';
import { useTells } from './tells.ts';
import { useVisits } from './visits.ts';
import { now, samePayment, sampleRestarted, undoable, useStore } from './store.ts';

type Data = { log: Did[]; /** What they asked us to stop bringing up: a budget's id, or "goal". */ quiet: string[]; /** The last day the app pointed out a habit, or was told "leave it", by what it was. */ said: Record<string, string>; sample: boolean };
type Actions = {
  /** Makes every change of a plan at once. */
  doIt(about: string, steps: Step[]): string;
  /** Returns what does it all again. */
  undo(id: string): () => void;
  hush(about: string, on?: boolean): void;
  say(what: string): void;
};

const KEEP = 200;
const empty: Data = { log: [], quiet: [], said: {}, sample: false };
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

function setLimits(limits: Record<string, number>) {
  const { categories, saveCategory } = useStore.getState();
  for (const c of categories) if (limits[c.id] !== undefined) saveCategory(withLimit(c, limits[c.id]));
}
/** One change, or the same change taken back. Money set aside is a row in the ledger, and `doIt` looks after it. */
function run(s: Step, back: boolean, settled?: true) {
  const main = useStore.getState();
  // A month that has ended gave every budget its usual size again already.
  if (s.do === 'move') { if (!settled) main.moveLimit(back ? s.to : s.from, back ? s.from : s.to, s.amount); }
  else if (s.do === 'hold') useJobs.getState().watch({ item: s.watch.item, limit: s.watch.limit, from: back ? s.watch.from : s.until });
  else if (s.do === 'save') { main.markGoal(s.skipId, back ? 0 : s.amount, s.to); if (!settled) main.resize(s.from, back ? s.amount : -s.amount); }
  // They wait for their month, and `endMonth` starts them.
  else if (s.do === 'budgets') { if (settled || s.month <= dayKey(now()).slice(0, 7)) setLimits(back ? s.was : s.limits); }
  else if (s.do === 'add') { if (back) main.takeFromWallet(s.id, s.to); else main.addToWallet({ id: s.id, by: s.by, amount: s.amount }, s.to); }
  else if (s.do === 'take_out') { if (back) main.takeFromWallet(s.id, s.to); else main.addToWallet({ id: s.id, by: 'out', amount: s.amount }, s.to); }
  else if (s.do === 'for_goal') main.payForGoal(s.spendId, !back, s.to);
}

export const useDid = create<Data & Actions>()(
  persist(
    (set, get) => ({
      ...empty,
      doIt: (about, planned) => {
        const { goal } = useStore.getState();
        const steps = planned.map((s): Step => ('goal' in s && !s.to && hasGoal(goal) ? { ...s, to: goalId(goal) } : s));
        let spendId: string | undefined;
        for (const s of steps) {
          run(s, false);
          if (s.do === 'set_aside') spendId = useStore.getState().plan({ item: s.item, amount: s.amount, categoryId: s.categoryId, on: s.on });
        }
        const did: Did = { id: newId(), at: now().toISOString(), about, steps, ...(spendId && { spendId }) };
        set((x) => ({ log: [...x.log, did].slice(-KEEP) }));
        return did.id;
      },
      undo: (id) => {
        const find = () => get().log.find((d) => d.id === id);
        const mark = (undone?: true) => set((x) => ({ log: x.log.map((d) => (d.id === id ? { ...d, undone } : d)) }));
        const did = find();
        if (!did || did.undone) return () => {};
        did.steps.forEach((s) => run(s, true, did.settled));
        const { spendId } = did;
        const putBack = spendId ? undoable(() => useStore.getState().takeBack('buy', spendId)) : undefined;
        mark(true);
        return () => {
          const then = find();
          if (!then?.undone) return;
          then.steps.forEach((s) => run(s, false, then.settled));
          putBack?.();
          mark();
        };
      },
      hush: (about, on = true) => set((x) => ({ quiet: on ? [...new Set([...x.quiet, about])] : x.quiet.filter((q) => q !== about) })),
      say: (what) => set((x) => ({ said: { ...x.said, [what]: dayKey(now()) } })),
    }),
    { name: 'spendiq-did', version: 2,
      // What a month had left was a step of its own until 29 December 2026.
      migrate: (old) => { const x = old as Data; return { ...x, log: (x.log ?? []).map((d) => ({ ...d, steps: d.steps.map((s) => { const was = s as unknown as { do: string; month: string; amount: number; goal: string }; return was.do === 'sweep' ? { do: 'add' as const, id: `left-${was.month}`, by: 'left' as const, amount: was.amount, goal: was.goal } : s; }) })) }; },
      storage: createJSONStorage(() => AsyncStorage), partialize: ({ log, quiet, said, sample }) => ({ log, quiet, said, sample }) },
  ),
);

/** Money that left a budget, for another one or for the goal, was that month's money. In the next, each has its usual size again. */
function endMonth() {
  const month = dayKey(now()).slice(0, 7);
  const over = useDid.getState().log.filter((d) => !d.undone && !d.settled && dayKey(new Date(d.at)).slice(0, 7) < month && d.steps.some((s) => s.do === 'move' || s.do === 'save' || (s.do === 'budgets' && s.month <= month)));
  if (!over.length) return;
  const ids = new Set(over.map((d) => d.id));
  useDid.setState((x) => ({ log: x.log.map((d) => (ids.has(d.id) ? { ...d, settled: true } : d)) }));
  const { moveLimit, resize } = useStore.getState();
  for (const s of over.flatMap((d) => d.steps)) {
    if (s.do === 'move') moveLimit(s.to, s.from, s.amount);
    else if (s.do === 'save') resize(s.from, s.amount);
  }
  // Only once every budget has its usual size again.
  for (const s of over.flatMap((d) => d.steps)) if (s.do === 'budgets') setLimits(s.limits);
}

function settle(restarted = false) {
  if (!useStore.persist.hasHydrated() || !useDid.persist.hasHydrated()) return;
  const { demo } = useStore.getState();
  if (demo !== useDid.getState().sample || restarted) useDid.setState({ ...empty, sample: demo });
  else endMonth();
}
useStore.persist.onFinishHydration(() => settle());
useDid.persist.onFinishHydration(() => settle());
settle();
useStore.subscribe((a, b) => {
  if (a.demo !== b.demo) settle();
  else if (sampleRestarted(a, b)) settle(true);
  else if (a.demoClock !== b.demoClock || a.ready !== b.ready) settle();
});

// An app left open over the end of a month has to notice too.
AppState.addEventListener('change', (state) => { if (state === 'active') settle(); });

/** What puts a plan back, by the skip that ended it. */
const redo = new Map<string, () => void>();
/** Skipping what was planned ends the whole plan: money borrowed for it goes home, and what was paused starts again. */
useStore.subscribe((a, b) => {
  if (a.skips === b.skips || a.demo !== b.demo) return;
  for (const k of a.skips) {
    const did = k.reservation && !b.skips.includes(k) && useDid.getState().log.find((d) => d.spendId === k.reservation!.id && !d.undone);
    if (did && !b.skips.some((x) => x.id === k.id)) redo.set(k.id, useDid.getState().undo(did.id));
  }
  for (const k of b.skips) if (redo.has(k.id) && !a.skips.some((x) => x.id === k.id)) {
    const again = redo.get(k.id)!;
    redo.delete(k.id);
    again();
  }
});
/** A skip said to have cost less than what it put in the wallet: the wallet keeps the new amount, and its budget gets the rest back. */
function lessSaved(skipId: string, amount: number) {
  const did = useDid.getState().log.find((d) => !d.undone && !d.settled && d.steps.some((s) => s.do === 'save' && s.skipId === skipId));
  if (!did) return useStore.getState().markGoal(skipId, amount);
  useDid.getState().undo(did.id);
  if (amount > 0) useDid.getState().doIt(did.about, did.steps.map((s) => (s.do === 'save' ? { ...s, amount } : s)));
}

/** What went to the wallet after a skip goes with that skip, whoever takes it back: they, or a payment at that shop an hour later. */
const unsaved = new Map<string, () => void>();
useStore.subscribe((a, b) => {
  if (a.skips === b.skips || a.demo !== b.demo || !useStore.persist.hasHydrated() || sampleRestarted(a, b)) return;
  for (const k of b.skips) {
    const still = a.skips.find((x) => x.id === k.id);
    if (k.goal && still?.goal === k.goal && still.amount !== k.amount && still.amount < k.goal) lessSaved(k.id, still.amount);
    if (!k.goal || still) continue;
    const did = useDid.getState().log.find((d) => !d.undone && d.steps.some((s) => s.do === 'save' && s.skipId === k.id));
    if (did) unsaved.set(k.id, useDid.getState().undo(did.id));
    useStore.getState().takeFromWallet(k.id);
  }
  for (const k of a.skips) if (unsaved.has(k.id) && !b.skips.some((x) => x.id === k.id)) {
    const again = unsaved.get(k.id)!;
    unsaved.delete(k.id);
    // An undo that put the whole store back has put the wallet and the budget back as well.
    if ([a.goal, ...a.otherGoals].some((g) => g.wallet?.some((r) => r.id === k.id))) useDid.setState(({ log }) => { const last = log.findLast((d) => d.undone && d.steps.some((s) => s.do === 'save' && s.skipId === k.id)); return { log: log.map((d) => (d === last ? { ...d, undone: undefined } : d)) }; });
    else again();
  }
});

useDid.subscribe((a, b) => {
  const choice = todayFound();
  if (!useDid.persist.hasHydrated() || !choice?.id || choice.opened) return;
  const { id } = choice;
  const key = `talk:${id}`;
  const action = a.log.at(-1);
  const acted = choice.seen && action && !action.undone && !!choice.about && action.about === choice.about && action.id !== b.log.at(-1)?.id;
  if (acted || (a.said[key] && !b.said[key])) reactToFound(id, 'useful');
});

let cachedWorld: {
  found: Ledger['found'];
  book: ReturnType<typeof useAbout.getState>['book'];
  s: ReturnType<typeof useStore.getState>;
  did: ReturnType<typeof useDid.getState>;
  jobs: ReturnType<typeof useJobs.getState>;
  choices: ReturnType<typeof useRepeatChoices.getState>['choices'];
  tells: ReturnType<typeof useTells.getState>['tells'];
  cards: ReturnType<typeof useCards.getState>['picked'];
  visits: Ledger['visits'];
  apps: Ledger['apps'];
  value: Ledger;
} | undefined;

/** Everything Home and the notifications decide from, as it is now. */
export function world(): Ledger {
  const s = useStore.getState();
  const did = useDid.getState();
  const jobs = useJobs.getState();
  const choices = useRepeatChoices.getState().choices;
  const { book } = useAbout.getState();
  const { tells } = useTells.getState();
  const cards = useCards.getState().picked;
  const visits = s.demo ? s.sample?.visits ?? seedVisits : useVisits.getState().seen;
  const { apps } = useVisits.getState();
  const found = todayFound();
  if (cachedWorld && cachedWorld.found === found && cachedWorld.visits === visits && cachedWorld.apps === apps && cachedWorld.cards === cards && cachedWorld.tells === tells && cachedWorld.book === book && cachedWorld.s === s && cachedWorld.did === did && cachedWorld.jobs === jobs && cachedWorld.choices === choices) {
    return cachedWorld.value;
  }
  const value: Ledger = { ...s, found, quiet: did.quiet, log: did.log, said: did.said, jobs, choices, tells, cards, visits, apps, same: samePayment(s), payday: about.read(book, ['payday'], now()).have.payday };
  cachedWorld = { found, book, s, did, jobs, choices, tells, cards, visits, apps, value };
  return value;
}
