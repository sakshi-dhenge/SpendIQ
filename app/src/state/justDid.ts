import { create } from 'zustand';
import { sampleRestarted, useStore } from './store.ts';

/** What was just done, in words, and the way back. There is one of these in the whole app, so undo is always in the same place. */
type Said = { n: number; text: string; undo?: () => void; /** From the bottom, where a page has more than one bar there. */ over?: number };
export const useJustDid = create<{ said?: Said }>()(() => ({}));

export const justDid = (text: string, undo?: () => void, over?: number) => useJustDid.setState(({ said }) => ({ said: { n: (said?.n ?? 0) + 1, text, undo, over } }));
export const forgetDid = () => useJustDid.setState({ said: undefined });

// The way back belongs to the month it was made in: their own money and the sample are never mixed.
useStore.subscribe((a, b) => { if (a.demo !== b.demo || a.ready !== b.ready || sampleRestarted(a, b)) forgetDid(); });

const nameOf = (x: unknown) => (x && typeof x === 'object' && 'id' in x ? x.id : x);
const plain = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** `was` became `then` by our change, and is `now` by now. Takes out our change and leaves what happened since. */
function without(was: unknown, then: unknown, now: unknown): unknown {
  if (now === then) return was;
  if (Array.isArray(was) && Array.isArray(then) && Array.isArray(now)) {
    const [had, got, has] = [was, then, now].map((xs) => new Map(xs.map((x) => [nameOf(x), x])));
    const rest = now.filter((x) => had.has(nameOf(x)) || !got.has(nameOf(x))).map((x) => (got.get(nameOf(x)) === x ? had.get(nameOf(x)) ?? x : x));
    return [...rest, ...was.filter((x) => !got.has(nameOf(x)) && !has.has(nameOf(x)))];
  }
  if (plain(was) && plain(then) && plain(now)) {
    const next = { ...now };
    for (const k of new Set([...Object.keys(was), ...Object.keys(then)])) if (was[k] !== then[k] && now[k] === then[k]) { if (k in was) next[k] = was[k]; else delete next[k]; }
    return next;
  }
  return now;
}

type Kept<D> = { getState: () => D; setState: (d: Partial<D>) => void };
/** Runs a change to a store that keeps no history, and returns what takes that change out again. */
export function andBack<D extends object>(store: Kept<D>, change: () => void): () => void {
  const before = store.getState();
  change();
  const after = store.getState();
  const touched = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => before[k as keyof D] !== after[k as keyof D]) as (keyof D)[];
  return () => {
    const now = store.getState();
    store.setState(Object.fromEntries(touched.map((k) => [k, without(before[k], after[k], now[k])])) as Partial<D>);
  };
}
