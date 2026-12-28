import { create } from 'zustand';

/** What was just done, in words, and the way back. There is one of these in the whole app, so undo is always in the same place. */
type Said = { n: number; text: string; undo?: () => void; /** From the bottom, where a page has more than one bar there. */ over?: number };
export const useJustDid = create<{ said?: Said }>()(() => ({}));

export const justDid = (text: string, undo?: () => void, over?: number) => useJustDid.setState(({ said }) => ({ said: { n: (said?.n ?? 0) + 1, text, undo, over } }));
export const forgetDid = () => useJustDid.setState({ said: undefined });

type Kept<D> = { getState: () => D; setState: (d: Partial<D>) => void };
/** Runs a change to a store that keeps no history, and returns what puts the store back. */
export function andBack<D extends object>(store: Kept<D>, change: () => void): () => void {
  const before = store.getState();
  change();
  const after = store.getState();
  const was = Object.fromEntries((Object.keys(before) as (keyof D)[]).filter((k) => before[k] !== after[k]).map((k) => [k, before[k]])) as Partial<D>;
  return () => store.setState({ ...Object.fromEntries(Object.keys(after).filter((k) => !(k in before)).map((k) => [k, undefined])), ...was } as Partial<D>);
}
