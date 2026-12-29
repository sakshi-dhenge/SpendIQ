import { useDid } from './did.ts';
import { andBack } from './justDid.ts';
import { useStore } from './store.ts';

/** Takes a skip out, with whatever of it went to the goal. Returns what puts both back. */
export function removeSkip(id: string): () => void {
  const sent = useDid.getState().log.find((d) => !d.undone && d.steps.some((s) => s.do === 'save' && s.skipId === id));
  const again = sent && useDid.getState().undo(sent.id);
  const back = andBack(useStore, () => useStore.getState().takeBack('skip', id));
  return () => { back(); again?.(); };
}
