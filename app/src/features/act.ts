import { router, type Href } from 'expo-router';
import type { Wish } from '../core/types.ts';
import type { CardAction } from '../brain/now.ts';
import { useDid } from '../state/did.ts';
import { undoable, useStore } from '../state/store.ts';

/**
 * Carries out what a card offers. Everything that touches money returns its own undo, and the rest returns nothing.
 * `how_much` isn't accepted: Home asks for the amount first, then sends `came_to` with it.
 */
export function act(a: Exclude<CardAction, { kind: 'how_much' }>): (() => void) | undefined {
  const main = useStore.getState();
  const { doIt, undo, say, log } = useDid.getState();
  switch (a.kind) {
    case 'open': router.push(a.route as Href); return undefined;
    // The sample month has a food app of its own, so the amount beside the camera is seen where it belongs.
    case 'talk': router.push(a.categoryId === 'food' && useStore.getState().demo ? '/shop' : { pathname: '/moment', params: { categoryId: a.categoryId, buying: '1' } }); return undefined;
    case 'ask': router.push({ pathname: '/ask', params: { q: a.question } }); return undefined;
    case 'leave': say(a.what); return undefined;
    case 'do': { const id = doIt(a.about, a.steps); return () => void undo(id); }
    case 'came_to': { const id = main.cameTo(a.spendId, a.amount); return id ? () => main.takeBack('buy', id) : undefined; }
    case 'same': return undoable(() => main.resolvePayment(a.first, a.second, a.same));
    case 'off': {
      // Money borrowed for the plan goes home with it.
      const did = log.find((d) => d.spendId === a.spendId && !d.undone);
      return did ? undo(did.id) : undoable(() => main.takeBack('buy', a.spendId));
    }
  }
}

/** Something they were waiting with is bought or skipped. Undone by its own id, because a skip can end a whole plan with it. */
export function decideWish(w: Wish, how: 'skip' | 'buy'): () => void {
  const main = useStore.getState();
  const id = main[how]({ item: w.item, amount: w.amount, categoryId: w.categoryId, heard: '' });
  main.dropWish(w.id);
  return () => {
    main.takeBack(how, id);
    useStore.setState((s) => ({ wishes: [...s.wishes.filter((x) => x.id !== w.id), w] }));
  };
}
